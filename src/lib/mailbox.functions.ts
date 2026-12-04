import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { mailboxId, mailboxPage, resumeAttachment } from "./mailbox";

export const getMailboxEmails = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator(mailboxPage).handler(async ({ context, data }) => {
  const { assertStaff } = await import("./staff-access.server");
  await assertStaff(context.supabase, context.userId, true);
  const password = process.env["IMAP_PASSWORD"];
  if (!password) return { available: false, message: "Mailbox connection is not configured.", emails: [], total: 0 };
  try {
    const { listMailbox } = await import("./mailbox.server");
    return { available: true, message: "", ...await listMailbox(password, data.page) };
  } catch {
    console.error("[mailbox] inbox read failed; check connection availability and saved credentials");
    return { available: false, message: "Mailbox could not be loaded. Please retry or check the saved mailbox credentials.", emails: [], total: 0 };
  }
});

export const getMailboxMessage = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator(z.object({ id: mailboxId, attachment: z.number().int().min(0).max(100).optional() })).handler(async ({ context, data }) => {
  const { assertStaff } = await import("./staff-access.server");
  await assertStaff(context.supabase, context.userId, true);
  const password = process.env["IMAP_PASSWORD"];
  if (!password) throw new Error("Mailbox connection is not configured.");
  const { readMailbox } = await import("./mailbox.server");
  let email;
  try { email = await readMailbox(password, data.id); } catch {
    console.error("[mailbox] message read failed; refresh inbox and check connection availability");
    throw new Error("This email could not be opened. Refresh and retry.");
  }
  if (data.attachment !== undefined) {
    const file = email.attachments[data.attachment];
    if (!file || !resumeAttachment(file.filename ?? "")) throw new Error("Select a PDF, DOCX or DOC resume.");
    const { Buffer } = await import("node:buffer");
    const content = typeof file.content === "string" ? Buffer.from(file.content, "base64") : Buffer.from(file.content instanceof ArrayBuffer ? new Uint8Array(file.content) : file.content);
    if (content.length > 10 * 1024 * 1024) throw new Error("Resume exceeds the 10 MB upload limit.");
    return { html: null, text: "", attachments: [], file: { name: file.filename ?? "resume.pdf", type: file.mimeType, base64: content.toString("base64") } };
  }
  return { html: email.html ?? null, text: email.text ?? "", file: null, attachments: email.attachments.map((file, index) => ({ index, name: file.filename ?? "Attachment", type: file.mimeType, resume: resumeAttachment(file.filename ?? "") })) };
});