import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Inbox, Eye, RefreshCw, Download, FileText, Loader2, Square } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { getMailboxEmails, getMailboxMessage } from "@/lib/mailbox.functions";
import { MAILBOX_PAGE_SIZE, type MailboxMessage } from "@/lib/mailbox";
import { deskDuplicate, deskSaveCandidate } from "@/lib/desk.functions";
import { candidateSchema, type DeskCandidateInput } from "@/lib/desk";
import { supabase } from "@/integrations/supabase/client";
import { emailResumeCandidate, importMailboxResumes, type ImportProgress } from "@/lib/mailbox-import";

type OpenMessage = Awaited<ReturnType<typeof getMailboxMessage>> & { email: MailboxMessage };
const dateLabel = (date: string) => { const value = new Date(date); return Number.isNaN(value.getTime()) ? "Date unavailable" : value.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }) + " IST"; };

export function MailboxInbox() {
  const load = useServerFn(getMailboxEmails), read = useServerFn(getMailboxMessage), duplicate = useServerFn(deskDuplicate), save = useServerFn(deskSaveCandidate);
  const qc = useQueryClient();
  const [page, setPage] = useState(0), [busy, setBusy] = useState(false), [progress, setProgress] = useState("");
  const [selected, setSelected] = useState<OpenMessage | null>(null);
  const [draft, setDraft] = useState<{ file: File; candidate: DeskCandidateInput } | null>(null);
  const [batch, setBatch] = useState<ImportProgress | null>(null);
  const stopBatch = useRef(false), batchLock = useRef(false);
  useEffect(() => () => { stopBatch.current = true; }, []);
  useEffect(() => {
    if (!batch?.running) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [batch?.running]);
  const query = useQuery({ queryKey: ["mailbox-emails", page], queryFn: () => load({ data: { page } }), retry: false, staleTime: 30000 });
  async function importAll() {
    if (busy || batchLock.current) return;
    batchLock.current = true; stopBatch.current = false; setBusy(true);
    try {
      const { data, error } = await supabase.auth.getUser();
      if (error || !data.user) throw new Error("Sign in again.");
      const userId = data.user.id;
      const { readDeskResume, resumeHash } = await import("@/lib/desk-resume");
      const { validateResumeFile } = await import("@/lib/resume-profile");
      await importMailboxResumes({
        stopped: () => stopBatch.current,
        update: setBatch,
        page: async pageNumber => {
          const result = await load({ data: { page: pageNumber } });
          if (!result.available) throw new Error(result.message);
          return result.emails;
        },
        attachments: async id => (await read({ data: { id } })).attachments,
        importFile: async (id, index) => {
          const response = await read({ data: { id, attachment: index } });
          if (!response.file) throw new Error("Attachment unavailable.");
          const file = new File([Uint8Array.from(atob(response.file.base64), c => c.charCodeAt(0))], response.file.name, { type: response.file.type });
          validateResumeFile(file);
          const hash = await resumeHash(file);
          if (await duplicate({ data: { hash } })) return "duplicate";
          const extracted = await readDeskResume(file, status => setBatch(previous => previous ? { ...previous, current: `${file.name} · ${status}` } : previous)).catch(() => candidateSchema.parse({ processing_status: "Manual entry" }));
          const candidate = emailResumeCandidate(extracted, file.name, hash);
          const path = `${userId}/${crypto.randomUUID()}.${file.name.split(".").pop()?.toLowerCase()}`;
          const upload = await supabase.storage.from("desk-resumes").upload(path, file);
          if (upload.error) throw new Error("Upload failed.");
          try {
            await save({ data: { ...candidate, resume_path: path } });
            return "imported";
          } catch (error) {
            await supabase.storage.from("desk-resumes").remove([path]);
            if (error instanceof Error && /email, mobile number or resume is already stored/i.test(error.message)) return "duplicate";
            throw error;
          }
        },
      });
    } catch { toast.error("Import stopped. Check your mailbox connection and sign-in, then retry; saved candidates are retained."); }
    finally {
      batchLock.current = false; setBusy(false);
      await qc.invalidateQueries({ queryKey: ["crm-candidates"] });
    }
  }
  async function attachment(index: number, importing: boolean) {
    if (!selected || busy) return;
    setBusy(true);
    try {
      const response = await read({ data: { id: selected.email.id, attachment: index } });
      if (!response.file) throw new Error("Attachment unavailable.");
      const bytes = Uint8Array.from(atob(response.file.base64), c => c.charCodeAt(0));
      const file = new File([bytes], response.file.name, { type: response.file.type });
      if (!importing) {
        const url = URL.createObjectURL(file), link = document.createElement("a"); link.href = url; link.download = file.name; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); return;
      }
      const { readDeskResume, resumeHash } = await import("@/lib/desk-resume");
      const { validateResumeFile } = await import("@/lib/resume-profile");
      validateResumeFile(file);
      const hash = await resumeHash(file), existing = await duplicate({ data: { hash } });
      if (existing) { toast.info("This resume is already in the CRM."); return; }
      setProgress("Reading resume…");
      const extracted = await readDeskResume(file, setProgress).catch(() => candidateSchema.parse({ processing_status: "Manual entry" }));
      setDraft({ file, candidate: { ...extracted, file_hash: hash, resume_name: file.name, source: "Email", processing_status: "Needs review" } });
    } catch { toast.error("The attachment could not be opened. Please retry."); }
    finally { setBusy(false); setProgress(""); }
  }
  async function saveResume() {
    if (!draft || busy) return;
    setBusy(true); let path = "", saved = false;
    try {
      const record = candidateSchema.parse(draft.candidate);
      if (!record.full_name.trim()) { toast.error("Enter the candidate's full name."); return; }
      const { data, error } = await supabase.auth.getUser();
      if (error || !data.user) throw new Error("Sign in again.");
      const existing = await duplicate({ data: { hash: record.file_hash } });
      if (existing) { toast.info("This resume is already in the CRM."); setDraft(null); return; }
      path = `${data.user.id}/${crypto.randomUUID()}.${draft.file.name.split(".").pop()?.toLowerCase()}`;
      const upload = await supabase.storage.from("desk-resumes").upload(path, draft.file);
      if (upload.error) throw new Error("Upload failed.");
      await save({ data: { ...record, resume_path: path } }); saved = true;
      setDraft(null); toast.success("Resume and candidate saved in the CRM.");
      await qc.invalidateQueries({ queryKey: ["crm-candidates"] });
    } catch { if (path && !saved) await supabase.storage.from("desk-resumes").remove([path]); toast.error("Could not save this resume. Check the profile and existing candidate records before retrying."); }
    finally { setBusy(false); }
  }
  return <section className="min-w-0 space-y-5">
    <div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><h2 className="flex items-center gap-2 font-display text-xl font-semibold"><Inbox className="size-5 shrink-0 text-primary" />Received emails</h2><p className="mt-2 break-all text-sm text-muted-foreground">info@jaydevassociates.com{query.data?.available ? ` · ${query.data.total} emails` : ""}</p></div><div className="flex flex-wrap gap-2"><Button disabled={busy || !query.data?.available} onClick={() => void importAll()}><FileText />Import all resumes to CRM</Button><Button variant="outline" size="icon" aria-label="Refresh received emails" disabled={busy || query.isFetching} onClick={() => void query.refetch()}><RefreshCw /></Button></div></div>
    {batch && <div className="space-y-3 border-y border-border py-4" role="status" aria-live="polite"><div className="flex items-center justify-between gap-3"><p className="font-semibold">{batch.running ? "Importing resumes…" : batch.cancelled ? "Import stopped" : batch.failed ? "Import finished with items to retry" : "Import complete"}</p>{batch.running && <Button variant="outline" size="sm" onClick={() => { stopBatch.current = true; }}><Square />Stop</Button>}</div>{batch.running && <progress className="h-2 w-full accent-primary" aria-label="Importing mailbox resumes" />}<p className="text-sm text-muted-foreground">{batch.checked} emails checked · {batch.imported} imported · {batch.duplicates} duplicates skipped · {batch.withoutResume} without resumes · {batch.failed} failed</p>{batch.current && <p className="break-words text-sm">{batch.current}</p>}{batch.errors.length > 0 && <details><summary className="cursor-pointer text-sm text-destructive">Items to retry</summary><ul className="mt-2 space-y-1 text-sm">{batch.errors.map((name, index) => <li key={index} className="break-words">{name}</li>)}</ul></details>}</div>}
    {query.isPending && <p className="text-muted-foreground">Loading received emails…</p>}
    {query.isError && <p role="alert" className="text-destructive">Mailbox could not be loaded. Please retry.</p>}
    {query.data && !query.data.available && <p role="alert" className="text-destructive">{query.data.message}</p>}
    {query.data?.available && !query.data.emails.length && <p className="text-muted-foreground">No emails on this page.</p>}
    <div className="divide-y divide-border">{query.data?.emails.map(email => <article key={email.id} className="flex min-w-0 flex-wrap justify-between gap-4 py-5"><div className="min-w-0 flex-1 basis-56"><h3 className="break-words font-semibold">{email.subject}</h3><p className="mt-2 break-all text-sm text-muted-foreground">From: {email.from}</p><p className="mt-2 text-xs text-muted-foreground">{dateLabel(email.createdAt)}</p></div><Button variant="outline" disabled={busy} onClick={async () => { setBusy(true); try { setSelected({ ...await read({ data: { id: email.id } }), email }); } catch { toast.error("This email could not be opened. Please retry."); } finally { setBusy(false); } }}><Eye />View email</Button></article>)}</div>
    {query.data?.available && <div className="flex flex-wrap items-center justify-end gap-3"><Button variant="outline" disabled={busy || page === 0 || query.isFetching} onClick={() => setPage(p => p - 1)}>Previous</Button><span className="text-sm text-muted-foreground">Page {page + 1} of {Math.max(1, Math.ceil(query.data.total / MAILBOX_PAGE_SIZE))}</span><Button variant="outline" disabled={busy || (page + 1) * MAILBOX_PAGE_SIZE >= query.data.total || query.isFetching} onClick={() => setPage(p => p + 1)}>Next</Button></div>}
    <Dialog open={Boolean(selected) && !draft} onOpenChange={open => { if (!open && !busy) setSelected(null); }}><DialogContent className="max-h-[90dvh] max-w-3xl overflow-y-auto"><DialogHeader><DialogTitle className="break-words">{selected?.email.subject}</DialogTitle><DialogDescription className="break-all">From: {selected?.email.from}</DialogDescription></DialogHeader>{selected?.html ? <iframe title="Received email message" sandbox="" referrerPolicy="no-referrer" srcDoc={'<meta http-equiv="Content-Security-Policy" content="default-src &#39;none&#39;; style-src &#39;unsafe-inline&#39;; img-src data:;">' + selected.html} className="h-[50dvh] w-full rounded-md border border-border" /> : <p className="max-h-[50dvh] overflow-y-auto whitespace-pre-wrap break-words text-sm">{selected?.text}</p>}
      <div className="divide-y divide-border">{selected?.attachments.map(file => <div key={file.index} className="flex flex-wrap items-center justify-between gap-3 py-3"><span className="min-w-0 flex-1 break-all text-sm">{file.name}</span>{file.resume && <div className="flex flex-wrap gap-2"><Button size="sm" variant="outline" disabled={busy} onClick={() => void attachment(file.index, false)}><Download />Download</Button><Button size="sm" disabled={busy} onClick={() => void attachment(file.index, true)}><FileText />Import to CRM</Button></div>}</div>)}</div>{progress && <p role="status" className="text-sm text-muted-foreground">{progress}</p>}
    </DialogContent></Dialog>
    <Dialog open={Boolean(draft)} onOpenChange={open => { if (!open && !busy) setDraft(null); }}><DialogContent className="max-h-[90dvh] max-w-3xl overflow-y-auto"><DialogHeader><DialogTitle>Review candidate</DialogTitle><DialogDescription className="break-all">{draft?.file.name}</DialogDescription></DialogHeader>{draft && <form onSubmit={event => { event.preventDefault(); void saveResume(); }} className="space-y-5"><div className="grid gap-4 sm:grid-cols-2">{(["full_name", "phone", "email", "education", "specialization", "college", "location", "preferred_location", "designation", "company", "desired_job"] as const).map(key => <div key={key}><Label htmlFor={`import-${key}`}>{({ full_name: "Full name", phone: "Phone", email: "Email", education: "Education", specialization: "Specialization", college: "College", location: "Location", preferred_location: "Preferred location", designation: "Designation", company: "Company", desired_job: "Desired job" })[key]}</Label><Input id={`import-${key}`} className="mt-2" required={key === "full_name"} type={key === "email" ? "email" : "text"} value={draft.candidate[key]} disabled={busy} onChange={e => setDraft({ ...draft, candidate: { ...draft.candidate, [key]: e.target.value } })} /></div>)}<div><Label htmlFor="import-experience">Experience (years)</Label><Input id="import-experience" className="mt-2" type="number" min="0" max="60" step="0.1" disabled={busy} value={draft.candidate.experience_years ?? ""} onChange={e => setDraft({ ...draft, candidate: { ...draft.candidate, experience_years: e.target.value ? Number(e.target.value) : null } })} /></div></div>{(["skills", "summary"] as const).map(key => <div key={key}><Label htmlFor={`import-${key}`}>{key === "skills" ? "Skills" : "Professional summary"}</Label><Textarea id={`import-${key}`} className="mt-2" rows={4} disabled={busy} value={draft.candidate[key]} onChange={e => setDraft({ ...draft, candidate: { ...draft.candidate, [key]: e.target.value } })} /></div>)}<div className="flex justify-end gap-3"><Button variant="outline" type="button" disabled={busy} onClick={() => setDraft(null)}>Cancel</Button><Button type="submit" disabled={busy}>{busy && <Loader2 className="animate-spin" />}Save to CRM</Button></div></form>}</DialogContent></Dialog>
  </section>;
}