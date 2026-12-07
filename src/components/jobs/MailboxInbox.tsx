import { Link } from "@tanstack/react-router";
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
import { deskDuplicate, deskSaveCandidate, deskRepairResume } from "@/lib/desk.functions";
import { candidateSchema, type DeskCandidateInput } from "@/lib/desk";
import { supabase } from "@/integrations/supabase/client";
import { emailResumeCandidate, importMailboxResumes, type ImportProgress } from "@/lib/mailbox-import";

import { mailboxSyncState, recordMailboxSync, reviewMailboxDocument } from "@/lib/mailbox-sync.functions";
import { delay, retryResumeReview } from "@/lib/resume-review";

type OpenMessage = Awaited<ReturnType<typeof getMailboxMessage>> & { email: MailboxMessage };
const dateLabel = (date: string) => { const value = new Date(date); return Number.isNaN(value.getTime()) ? "Date unavailable" : value.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }) + " IST"; };

export function MailboxInbox({ automaticOnly = false }: { automaticOnly?: boolean }) {
  const load = useServerFn(getMailboxEmails), read = useServerFn(getMailboxMessage), duplicate = useServerFn(deskDuplicate), save = useServerFn(deskSaveCandidate);
  const state = useServerFn(mailboxSyncState), mark = useServerFn(recordMailboxSync), review = useServerFn(reviewMailboxDocument), repair = useServerFn(deskRepairResume);
  const qc = useQueryClient();
  const history = useQuery({ queryKey: ["mailbox-sync"], queryFn: () => state(), retry: false });
  const autoStarted = useRef(false), autoPaused = useRef(false), syncCallback = useRef<() => void>(() => {});
  const [page, setPage] = useState(0), [busy, setBusy] = useState(false), [progress, setProgress] = useState("");
  const [selected, setSelected] = useState<OpenMessage | null>(null);
  const [draft, setDraft] = useState<{ file: File; candidate: DeskCandidateInput; emailId: string; index: number; receivedAt: string } | null>(null);
  const [batch, setBatch] = useState<ImportProgress | null>(null);
  const stopBatch = useRef(false), batchLock = useRef(false);
  useEffect(() => () => { stopBatch.current = true; }, []);
  useEffect(() => {
    if (!batch?.running) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [batch?.running]);
  const query = useQuery({ queryKey: ["mailbox-emails", page], queryFn: () => load({ data: { page } }), retry: false, staleTime: 30000, refetchInterval: 60000 });
  useEffect(() => {
    syncCallback.current = () => { if (!autoPaused.current) void importAll(); };
  });
  useEffect(() => {
    if (!query.data?.available || !history.data || autoStarted.current) return;
    autoStarted.current = true; syncCallback.current();
    const timer = setInterval(() => syncCallback.current(), 60000);
    return () => { clearInterval(timer); autoStarted.current = false; };
  }, [query.data?.available, Boolean(history.data)]);
  async function reviewedCandidate(file: File, notify: (message: string) => void) {
    const { readDeskResume } = await import("@/lib/desk-resume");
    const extracted = await readDeskResume(file, notify);
    if (extracted.extracted_text.trim().length < 20) throw new Error("Unreadable resume: manual review needed.");
    let analysis: Awaited<ReturnType<typeof reviewMailboxDocument>> | null = null;
    const result = await retryResumeReview(async () => {
      analysis = await review({ data: { text: extracted.extracted_text, filename: file.name } });
      return analysis.busy ? { status: "busy", message: "Groq busy", retryAfter: analysis.retryAfter } : { status: "updated", message: "Reviewed" };
    }, () => stopBatch.current, notify);
    if (result.status === "busy") throw new Error("Groq busy; retry later.");
    // Assignment occurs in the awaited callback; retain a typed read after it.
    const resolved = analysis as Awaited<ReturnType<typeof reviewMailboxDocument>> | null;
    if (!resolved || resolved.kind === "uncertain") throw new Error("Candidate identity unclear; manual review needed.");
    if (resolved.kind === "non_candidate") return null;
    const profile = candidateSchema.parse({ ...extracted, ...resolved.profile, processing_status: "Ready", source: "Email" });
    if (!profile.full_name) throw new Error("Candidate name unclear; manual review needed.");
    return profile;
  }
  async function importAll() {
    if (busy || batchLock.current || !history.data) return;
    autoPaused.current = false;
    batchLock.current = true; stopBatch.current = false; setBusy(true);
    try {
      const { data, error } = await supabase.auth.getUser();
      if (error || !data.user) throw new Error("Sign in again.");
      const userId = data.user.id;
      const { resumeHash } = await import("@/lib/desk-resume");
      const { validateResumeFile } = await import("@/lib/resume-profile");
      const syncStarted = new Date().toISOString();
      const syncState = await state();
      const result = await importMailboxResumes({
        completed: new Set(syncState.completed),
        complete: async id => { await mark({ data: { id, status: "email_complete" } }); },
        stopped: () => stopBatch.current,
        update: setBatch,
        page: async pageNumber => {
          const result = await load({ data: { page: pageNumber, ...(syncState.since ? { since: syncState.since } : {}) } });
          if (!result.available) throw new Error(result.message);
          return result.emails;
        },
        attachments: async id => (await read({ data: { id } })).attachments,
        importFile: async (id, index, message) => {
          const previous = syncState.files[`${id}:${index}`];
          if (previous) return previous.status === "excluded" ? "excluded" : "duplicate";
          const response = await read({ data: { id, attachment: index } });
          if (!response.file) throw new Error("Attachment unavailable.");
          const file = new File([Uint8Array.from(atob(response.file.base64), c => c.charCodeAt(0))], response.file.name, { type: response.file.type });
          validateResumeFile(file);
          const hash = await resumeHash(file);
          const existing = await duplicate({ data: { hash } });
          if (existing) {
            const checked = await retryResumeReview(() => repair({ data: { id: existing.id } }), () => stopBatch.current, message => setProgress(message));
            if (!["updated", "cached", "excluded"].includes(checked.status)) throw new Error(checked.message);
            await mark({ data: { id, index, status: checked.status === "excluded" ? "excluded" : "duplicate", candidateId: existing.id } });
            await delay(2200);
            return checked.status === "excluded" ? "excluded" : "duplicate";
          }
          const extracted = await reviewedCandidate(file, status => setBatch(previous => previous ? { ...previous, current: `${file.name} · ${status}` } : previous));
          await delay(2200);
          if (!extracted) { await mark({ data: { id, index, status: "excluded" } }); return "excluded"; }
          const candidate = { ...emailResumeCandidate(extracted, file.name, hash), processing_status: "Ready" as const };
          const path = `${userId}/${crypto.randomUUID()}.${file.name.split(".").pop()?.toLowerCase()}`;
          const upload = await supabase.storage.from("desk-resumes").upload(path, file);
          if (upload.error) throw new Error("Upload failed.");
          let persisted = false;
          try {
            const saved = await save({ data: { ...candidate, resume_path: path, receivedAt: new Date(message.createdAt).toISOString() } });
            persisted = true;
            // Never remove a saved candidate’s file if only tracking fails.
            await mark({ data: { id, index, status: "imported", candidateId: saved.id } }).catch(() => { throw new Error("Saved but tracking needs retry."); });
            return "imported";
          } catch (error) {
            if (!persisted) await supabase.storage.from("desk-resumes").remove([path]);
            if (error instanceof Error && /email, mobile number or resume is already stored/i.test(error.message)) return "duplicate";
            throw error;
          }
        },
      });
      if (!result.failed && !result.cancelled) await mark({ data: { id: "mailbox_sync", status: "sync_complete", since: syncStarted } });
      else autoPaused.current = true;
    } catch { autoPaused.current = true; toast.error("Import stopped. Check your mailbox connection and sign-in, then retry; saved candidates are retained."); }
    finally {
      batchLock.current = false; setBusy(false);
      await Promise.all([qc.invalidateQueries({ queryKey: ["crm-candidates"] }), qc.invalidateQueries({ queryKey: ["mailbox-sync"] })]);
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
      const { resumeHash } = await import("@/lib/desk-resume");
      const { validateResumeFile } = await import("@/lib/resume-profile");
      validateResumeFile(file);
      const hash = await resumeHash(file), existing = await duplicate({ data: { hash } });
      if (existing) { await mark({ data: { id: selected.email.id, index, status: "duplicate", candidateId: existing.id } }); await qc.invalidateQueries({ queryKey: ["mailbox-sync"] }); toast.info(`Already in CRM: ${existing.full_name}. Search by this name or open its linked record.`); return; }
      setProgress("Reading resume…");
      const extracted = await reviewedCandidate(file, setProgress);
      if (!extracted) { await mark({ data: { id: selected.email.id, index, status: "excluded" } }); await qc.invalidateQueries({ queryKey: ["mailbox-sync"] }); toast.info("Not a candidate resume; excluded from CRM."); return; }
      setDraft({ file, emailId: selected.email.id, index, receivedAt: new Date(selected.email.createdAt).toISOString(), candidate: { ...extracted, file_hash: hash, resume_name: file.name, source: "Email", processing_status: "Ready" } });
    } catch (error) { toast.error(error instanceof Error ? error.message : "The attachment could not be opened. Please retry."); }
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
      const candidate = await save({ data: { ...record, resume_path: path, receivedAt: draft.receivedAt } }); saved = true;
      await mark({ data: { id: draft.emailId, index: draft.index, status: "imported", candidateId: candidate.id } });
      await qc.invalidateQueries({ queryKey: ["mailbox-sync"] });
      setDraft(null); toast.success("Resume and candidate saved in the CRM.");
      await qc.invalidateQueries({ queryKey: ["crm-candidates"] });
    } catch { if (path && !saved) await supabase.storage.from("desk-resumes").remove([path]); toast.error("Could not save this resume. Check the profile and existing candidate records before retrying."); }
    finally { setBusy(false); }
  }
  if (automaticOnly) return <div role="status" className="mb-4 text-sm text-muted-foreground">{batch?.running ? `Email intake: ${batch.current || "checking new resumes…"}` : batch?.failed ? "Email intake paused: some documents need manual review in Received emails." : "Automatic email intake active while this page is open."}</div>;
  return <section className="min-w-0 space-y-5">
    <div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><h2 className="flex items-center gap-2 font-display text-xl font-semibold"><Inbox className="size-5 shrink-0 text-primary" />Received emails</h2><p className="mt-2 break-all text-sm text-muted-foreground">info@jaydevassociates.com{query.data?.available ? ` · ${query.data.total} emails` : ""}</p></div><div className="flex flex-wrap gap-2"><Button disabled={busy || !query.data?.available} onClick={() => void importAll()}><FileText />Sync new resumes to CRM</Button><Button variant="outline" size="icon" aria-label="Refresh received emails" disabled={busy || query.isFetching} onClick={() => void query.refetch()}><RefreshCw /></Button></div></div>
    {batch && <div className="space-y-3 border-y border-border py-4" role="status" aria-live="polite"><div className="flex items-center justify-between gap-3"><p className="font-semibold">{batch.running ? "Importing resumes…" : batch.cancelled ? "Import stopped" : batch.failed ? "Import finished with items to retry" : "Import complete"}</p>{batch.running && <Button variant="outline" size="sm" onClick={() => { stopBatch.current = true; }}><Square />Stop</Button>}</div>{batch.running && <progress className="h-2 w-full accent-primary" aria-label="Importing mailbox resumes" />}<p className="text-sm text-muted-foreground">{batch.checked} emails checked · {batch.imported} imported · {batch.duplicates} duplicates skipped · {batch.excluded} non-candidate documents · {batch.withoutResume} without resumes · {batch.failed} failed</p>{batch.current && <p className="break-words text-sm">{batch.current}</p>}{batch.errors.length > 0 && <details><summary className="cursor-pointer text-sm text-destructive">Items to retry</summary><ul className="mt-2 space-y-1 text-sm">{batch.errors.map((name, index) => <li key={index} className="break-words">{name}</li>)}</ul></details>}</div>}
    {query.isPending && <p className="text-muted-foreground">Loading received emails…</p>}
    {query.isError && <p role="alert" className="text-destructive">Mailbox could not be loaded. Please retry.</p>}
    {query.data && !query.data.available && <p role="alert" className="text-destructive">{query.data.message}</p>}
    {query.data?.available && !query.data.emails.length && <p className="text-muted-foreground">No emails on this page.</p>}
    <div className="divide-y divide-border">{query.data?.emails.map(email => <article key={email.id} className="flex min-w-0 flex-wrap justify-between gap-4 py-5"><div className="min-w-0 flex-1 basis-56"><h3 className="break-words font-semibold">{email.subject}</h3>{Object.entries(history.data?.files ?? {}).filter(([key]) => key.startsWith(`${email.id}:`)).map(([key, file]) => <p key={key} className="mt-1 text-xs text-muted-foreground">{file.status === "excluded" ? "Not a candidate resume" : "Imported to CRM"}{file.candidateId && <Link className="ml-2 underline" to="/crm" search={{ candidate: file.candidateId }}>Open candidate</Link>}</p>)}{history.data?.completed.includes(email.id) && !Object.keys(history.data.files).some(key => key.startsWith(`${email.id}:`)) && <p className="mt-1 text-xs text-muted-foreground">Checked · No resume</p>}<p className="mt-2 break-all text-sm text-muted-foreground">From: {email.from}</p><p className="mt-2 text-xs text-muted-foreground">{dateLabel(email.createdAt)}</p></div><Button variant="outline" disabled={busy} onClick={async () => { setBusy(true); try { setSelected({ ...await read({ data: { id: email.id } }), email }); } catch { toast.error("This email could not be opened. Please retry."); } finally { setBusy(false); } }}><Eye />View email</Button></article>)}</div>
    {query.data?.available && <div className="flex flex-wrap items-center justify-end gap-3"><Button variant="outline" disabled={busy || page === 0 || query.isFetching} onClick={() => setPage(p => p - 1)}>Previous</Button><span className="text-sm text-muted-foreground">Page {page + 1} of {Math.max(1, Math.ceil(query.data.total / MAILBOX_PAGE_SIZE))}</span><Button variant="outline" disabled={busy || (page + 1) * MAILBOX_PAGE_SIZE >= query.data.total || query.isFetching} onClick={() => setPage(p => p + 1)}>Next</Button></div>}
    <Dialog open={Boolean(selected) && !draft} onOpenChange={open => { if (!open && !busy) setSelected(null); }}><DialogContent className="max-h-[90dvh] max-w-3xl overflow-y-auto"><DialogHeader><DialogTitle className="break-words">{selected?.email.subject}</DialogTitle><DialogDescription className="break-all">From: {selected?.email.from}</DialogDescription></DialogHeader>{selected?.html ? <iframe title="Received email message" sandbox="" referrerPolicy="no-referrer" srcDoc={'<meta http-equiv="Content-Security-Policy" content="default-src &#39;none&#39;; style-src &#39;unsafe-inline&#39;; img-src data:;">' + selected.html} className="h-[50dvh] w-full rounded-md border border-border" /> : <p className="max-h-[50dvh] overflow-y-auto whitespace-pre-wrap break-words text-sm">{selected?.text}</p>}
      <div className="divide-y divide-border">{selected?.attachments.map(file => <div key={file.index} className="flex flex-wrap items-center justify-between gap-3 py-3"><span className="min-w-0 flex-1 break-all text-sm">{file.name}</span>{file.resume && <div className="flex flex-wrap gap-2"><Button size="sm" variant="outline" disabled={busy} onClick={() => void attachment(file.index, false)}><Download />Download</Button><Button size="sm" disabled={busy} onClick={() => void attachment(file.index, true)}><FileText />Import to CRM</Button></div>}</div>)}</div>{progress && <p role="status" className="text-sm text-muted-foreground">{progress}</p>}
    </DialogContent></Dialog>
    <Dialog open={Boolean(draft)} onOpenChange={open => { if (!open && !busy) setDraft(null); }}><DialogContent className="max-h-[90dvh] max-w-3xl overflow-y-auto"><DialogHeader><DialogTitle>Review candidate</DialogTitle><DialogDescription className="break-all">{draft?.file.name}</DialogDescription></DialogHeader>{draft && <form onSubmit={event => { event.preventDefault(); void saveResume(); }} className="space-y-5"><div className="grid gap-4 sm:grid-cols-2">{(["full_name", "phone", "email", "education", "specialization", "college", "location", "preferred_location", "designation", "company", "desired_job"] as const).map(key => <div key={key}><Label htmlFor={`import-${key}`}>{({ full_name: "Full name", phone: "Phone", email: "Email", education: "Education", specialization: "Specialization", college: "College", location: "Location", preferred_location: "Preferred location", designation: "Designation", company: "Company", desired_job: "Desired job" })[key]}</Label><Input id={`import-${key}`} className="mt-2" required={key === "full_name"} type={key === "email" ? "email" : "text"} value={draft.candidate[key]} disabled={busy} onChange={e => setDraft({ ...draft, candidate: { ...draft.candidate, [key]: e.target.value } })} /></div>)}<div><Label htmlFor="import-experience">Experience (years)</Label><Input id="import-experience" className="mt-2" type="number" min="0" max="60" step="0.1" disabled={busy} value={draft.candidate.experience_years ?? ""} onChange={e => setDraft({ ...draft, candidate: { ...draft.candidate, experience_years: e.target.value ? Number(e.target.value) : null } })} /></div></div>{(["skills", "summary"] as const).map(key => <div key={key}><Label htmlFor={`import-${key}`}>{key === "skills" ? "Skills" : "Professional summary"}</Label><Textarea id={`import-${key}`} className="mt-2" rows={4} disabled={busy} value={draft.candidate[key]} onChange={e => setDraft({ ...draft, candidate: { ...draft.candidate, [key]: e.target.value } })} /></div>)}<div className="flex justify-end gap-3"><Button variant="outline" type="button" disabled={busy} onClick={() => setDraft(null)}>Cancel</Button><Button type="submit" disabled={busy}>{busy && <Loader2 className="animate-spin" />}Save to CRM</Button></div></form>}</DialogContent></Dialog>
  </section>;
}