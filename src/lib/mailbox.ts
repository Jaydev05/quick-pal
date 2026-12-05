import { z } from "zod";

export const mailboxId = z.string().regex(/^[A-Za-z0-9_-]{6,64}$/, "Select a valid mailbox message.");
export const mailboxPage = z.object({ page: z.number().int().min(0).max(10000).default(0) });
export const resumeAttachment = (name: string) => /\.(pdf|docx|doc)$/i.test(name);
export const MAILBOX_PAGE_SIZE = 25;
export function pageUids(uids: number[], page: number) {
  return [...uids].sort((a, b) => b - a).slice(page * MAILBOX_PAGE_SIZE, (page + 1) * MAILBOX_PAGE_SIZE);
}
export type MailboxMessage = { id: string; from: string; to: string[]; subject: string; createdAt: string };