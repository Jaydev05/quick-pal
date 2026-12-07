import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { mailboxId } from "./mailbox";

// Existing private audit records are the durable import ledger, not browser storage.
export const mailboxSyncState = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const { assertStaff } = await import("./staff-access.server");
  await assertStaff(context.supabase, context.userId, true);
  const completed: string[] = [], files: Record<string, { status: string; candidateId: string | null }> = {};
  let since = "";
  for (let page = 0; ; page++) {
    const { data, error } = await context.supabase.from("desk_activity").select("action,label,entity_id")
      .eq("entity_type", "mailbox_sync").order("created_at").order("id").range(page * 500, page * 500 + 499);
    if (error) throw new Error("Import history could not be loaded.");
    for (const row of data ?? []) {
      if (row.action === "email_complete") completed.push(row.label);
      else if (row.action === "sync_complete") since = row.label;
      else files[row.label] = { status: row.action, candidateId: row.entity_id };
    }
    if ((data?.length ?? 0) < 500) break;
  }
  return { completed, files, since };
});

export const recordMailboxSync = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: mailboxId, index: z.number().int().min(0).max(100).optional(), status: z.enum(["imported", "duplicate", "excluded", "email_complete", "sync_complete"]), candidateId: z.string().uuid().nullable().default(null), since: z.string().datetime().optional() }))
  .handler(async ({ context, data }) => {
    const { assertStaff } = await import("./staff-access.server");
    await assertStaff(context.supabase, context.userId, true);
    if (data.candidateId) {
      const { data: candidate, error } = await context.supabase.from("desk_candidates").select("id").eq("id", data.candidateId).maybeSingle();
      if (error || !candidate) throw new Error("Candidate could not be linked to this email.");
    }
    const label = data.status === "sync_complete" ? data.since : data.index === undefined ? data.id : `${data.id}:${data.index}`;
    if (!label) throw new Error("Missing import reference.");
    const { error } = await context.supabase.from("desk_activity").insert({ entity_type: "mailbox_sync", action: data.status, label, entity_id: data.candidateId, actor_id: context.userId });
    if (error) throw new Error("Import status could not be recorded. Saved resumes are retained.");
    return { ok: true };
  });

export const reviewMailboxDocument = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator(z.object({ text: z.string().min(20).max(60000), filename: z.string().max(300) }))
  .handler(async ({ context, data }) => {
    const { assertStaff } = await import("./staff-access.server");
    await assertStaff(context.supabase, context.userId, true);
    const { localDocumentKind } = await import("./resume-review");
    if (localDocumentKind(data.text, data.filename) === "non_candidate") return { kind: "non_candidate" as const, profile: {}, busy: false, retryAfter: 0 };
    const { groqReviewDocument, ResumeBusyError } = await import("./groq-resume.server");
    try { return { ...await groqReviewDocument(data.text), busy: false, retryAfter: 0 }; }
    catch (error) {
      if (error instanceof ResumeBusyError) return { kind: "uncertain" as const, profile: {}, busy: true, retryAfter: error.retryAfter };
      throw error;
    }
  });