import { describe, expect, it, vi } from "vitest";
import { mailboxId, pageUids, resumeAttachment } from "./mailbox";
import { connectMailboxTransport, type MailboxTransport } from "./mailbox-transport.server";

describe("private mailbox rules", () => {
  const transport: MailboxTransport = {
    readable: new ReadableStream<Uint8Array>(), write: async () => {}, close: () => {},
  };
  it("uses native secure sockets on the published runtime, not Node TLS", async () => {
    const connectors = { edge: vi.fn(async () => transport), node: vi.fn(async () => transport) };
    expect(await connectMailboxTransport("Cloudflare-Workers", connectors)).toBe(transport);
    expect(connectors.edge).toHaveBeenCalledOnce();
    expect(connectors.node).not.toHaveBeenCalled();
  });
  it("retains TLS for local development", async () => {
    const connectors = { edge: vi.fn(async () => transport), node: vi.fn(async () => transport) };
    await connectMailboxTransport("Node.js", connectors);
    expect(connectors.node).toHaveBeenCalledOnce();
    expect(connectors.edge).not.toHaveBeenCalled();
  });
  it("does not retry live failures with unsupported Node sockets", async () => {
    const connectors = { edge: vi.fn(async () => { throw new Error("Connection failed"); }), node: vi.fn(async () => transport) };
    await expect(connectMailboxTransport("Cloudflare-Workers", connectors)).rejects.toThrow("Connection failed");
    expect(connectors.node).not.toHaveBeenCalled();
  });
  it("makes all 250 existing emails accessible in newest-first pages", () => {
    const uids = Array.from({ length: 250 }, (_, i) => i + 1);
    expect(pageUids(uids, 0)).toEqual(Array.from({ length: 25 }, (_, i) => 250 - i));
    expect(pageUids(uids, 9)).toEqual(Array.from({ length: 25 }, (_, i) => 25 - i));
    expect(pageUids(uids, 10)).toEqual([]);
  });
  it("rejects message references that could inject mailbox commands", () => {
    expect(mailboxId.safeParse("123:42").success).toBe(true);
    expect(mailboxId.safeParse("123:42\r\nDELETE INBOX").success).toBe(false);
  });
  it("allows only existing supported resume formats for CRM imports", () => {
    expect(["cv.PDF", "cv.docx", "cv.doc"].map(resumeAttachment)).toEqual([true, true, true]);
    expect(resumeAttachment("cv.exe")).toBe(false);
  });
});