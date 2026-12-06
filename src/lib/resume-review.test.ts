import { describe, it, expect } from "vitest";
import { localDocumentKind, retryResumeReview } from "./resume-review";
describe("candidate resume review", () => {
  it("isolates brochures but does not discard a resume based only on its filename", () => {
    expect(localDocumentKind("Our company services and price list", "brochure.pdf")).toBe("non_candidate");
    expect(localDocumentKind("Resume Work experience Education", "invoice.pdf")).toBe("uncertain");
  });
  it("retries temporary busy responses and retains success", async () => {
    let calls = 0; const waits: number[] = [];
    const result = await retryResumeReview(async () => ++calls < 3 ? { status: "busy", message: "busy", retryAfter: 8 } : { status: "updated", message: "saved" }, () => false, () => {}, async ms => { waits.push(ms); });
    expect(calls).toBe(3); expect(waits).toEqual([8000, 8000]); expect(result.status).toBe("updated");
  });
  it("bounds retries instead of running forever", async () => {
    let calls = 0; await retryResumeReview(async () => { calls++; return { status: "busy", message: "busy" }; }, () => false, () => {}, async () => {});
    expect(calls).toBe(5);
  });
  it("does not reprocess cached reviews", async () => {
    let calls = 0; await retryResumeReview(async () => { calls++; return { status: "cached", message: "done" }; }, () => false, () => {}, async () => { throw new Error("Unexpected wait"); }); expect(calls).toBe(1);
  });
});