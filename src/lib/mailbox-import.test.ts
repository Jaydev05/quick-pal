import { describe, expect, it } from "vitest";
import { candidateSchema } from "./desk";
import { emailResumeCandidate, importMailboxResumes } from "./mailbox-import";
const message = (id: string) => ({ id, from: "sender@example.com", to: [], subject: id, createdAt: "" });
describe("one-click email resume import", () => {
  it("reads all old email pages and all supported attachments, not only the visible page", async () => {
    const imported: string[] = [];
    const result = await importMailboxResumes({ page: async p => p < 2 ? [message(String(p))] : [], attachments: async () => [{ index: 0, name: "one.pdf", resume: true }, { index: 1, name: "two.docx", resume: true }, { index: 2, name: "image.png", resume: false }], importFile: async (id, i) => { imported.push(`${id}:${i}`); return "imported"; }, stopped: () => false, update: () => {} });
    expect(imported).toEqual(["0:0", "0:1", "1:0", "1:1"]); expect(result.imported).toBe(4); expect(result.checked).toBe(2);
  });
  it("skips duplicate resumes and continues after an individual failed attachment", async () => {
    const result = await importMailboxResumes({ page: async p => p === 0 ? [message("a"), message("b"), message("c")] : [], attachments: async () => [{ index: 0, name: "cv.pdf", resume: true }], importFile: async id => { if (id === "b") throw new Error("failed"); return id === "a" ? "duplicate" : "imported"; }, stopped: () => false, update: () => {} });
    expect(result.duplicates).toBe(1); expect(result.failed).toBe(1); expect(result.imported).toBe(1);
  });
  it("stops between attachments without discarding completed imports", async () => {
    let stopped = false;
    const result = await importMailboxResumes({ page: async () => [message("a")], attachments: async () => [{ index: 0, name: "a.doc", resume: true }, { index: 1, name: "b.pdf", resume: true }], importFile: async () => { stopped = true; return "imported"; }, stopped: () => stopped, update: () => {} });
    expect(result.imported).toBe(1); expect(result.cancelled).toBe(true); expect(result.running).toBe(false);
  });
  it("saves unreadable resumes using a labelled filename fallback, without inventing contact information", () => {
    const candidate = emailResumeCandidate(candidateSchema.parse({}), "Asha Resume.doc", "a".repeat(64));
    expect(candidate.full_name).toBe("Asha Resume"); expect(candidate.email).toBe(""); expect(candidate.notes).toContain("attachment filename"); expect(candidate.processing_status).toBe("Needs review"); expect(candidate.source).toBe("Email");
  });
  it("preserves extracted candidate identity instead of using the email sender", () => {
    const candidate = emailResumeCandidate(candidateSchema.parse({ full_name: "Asha Patil", email: "asha@example.com" }), "cv.pdf", "b".repeat(64));
    expect(candidate.full_name).toBe("Asha Patil"); expect(candidate.email).toBe("asha@example.com");
  });
  it("skips messages without resumes and avoids scanning repeated pages indefinitely", async () => {
    const result = await importMailboxResumes({ page: async () => [message("a")], attachments: async () => [], importFile: async () => { throw new Error("Must not import"); }, stopped: () => false, update: () => {} });
    expect(result.checked).toBe(1); expect(result.withoutResume).toBe(1); expect(result.imported).toBe(0);
  });
  it("reports interrupted pagination without losing earlier saved candidates", async () => {
    let imported = 0, failed = 0, running = true;
    await expect(importMailboxResumes({ page: async p => { if (p) throw new Error("Connection lost"); return [message("a")]; }, attachments: async () => [{ index: 0, name: "cv.pdf", resume: true }], importFile: async () => "imported", stopped: () => false, update: state => { imported = state.imported; failed = state.failed; running = state.running; } })).rejects.toThrow("Connection lost");
    expect(imported).toBe(1); expect(failed).toBe(1); expect(running).toBe(false);
  });
});