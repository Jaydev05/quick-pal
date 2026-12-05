import { describe, expect, it } from "vitest";
import { mailboxId, pageUids, resumeAttachment } from "./mailbox";

describe("private mailbox rules", () => {
  it("makes all 250 existing emails accessible in newest-first pages", () => {
    const uids = Array.from({ length: 250 }, (_, i) => i + 1);
    expect(pageUids(uids, 0)).toEqual(Array.from({ length: 25 }, (_, i) => 250 - i));
    expect(pageUids(uids, 9)).toEqual(Array.from({ length: 25 }, (_, i) => 25 - i));
    expect(pageUids(uids, 10)).toEqual([]);
  });
  it("rejects message references that could inject mailbox commands", () => {
    expect(mailboxId.safeParse("1a2448b798608474").success).toBe(true);
    expect(mailboxId.safeParse("1a2448b7/../../labels").success).toBe(false);
  });
  it("allows only existing supported resume formats for CRM imports", () => {
    expect(["cv.PDF", "cv.docx", "cv.doc"].map(resumeAttachment)).toEqual([true, true, true]);
    expect(resumeAttachment("cv.exe")).toBe(false);
  });
});