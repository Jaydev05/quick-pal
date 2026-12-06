export type DocumentKind = "candidate" | "non_candidate" | "uncertain";
export function localDocumentKind(text: string, filename = ""): DocumentKind {
  const resume = /\b(curriculum vitae|resume|career objective|work experience|employment history|educational qualification|personal details)\b/i.test(text);
  const document = /\b(invoice|quotation|purchase order|newsletter|brochure|job description|company profile)\b/i.test(`${filename} ${text.slice(0, 500)}`);
  return document && !resume ? "non_candidate" : "uncertain";
}
export const delay = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));
export type ReviewResult = { status: "updated" | "cached" | "excluded" | "unreadable" | "failed" | "busy"; message: string; retryAfter?: number };
export async function retryResumeReview(run: () => Promise<ReviewResult>, stopped: () => boolean, notify: (message: string) => void, wait = delay): Promise<ReviewResult> {
  for (let attempt = 0; ; attempt++) {
    const result = await run();
    if (result.status !== "busy" || attempt >= 4 || stopped()) return result;
    const seconds = Math.min(120, Math.max(3, result.retryAfter ?? 15 * (attempt + 1)));
    notify(`Groq is busy. Retrying in ${seconds} seconds…`);
    await wait(seconds * 1000);
    if (stopped()) return result;
  }
}