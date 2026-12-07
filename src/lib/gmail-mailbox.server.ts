import { Buffer } from "node:buffer";
import PostalMime from "postal-mime";
import { MAILBOX_PAGE_SIZE } from "./mailbox";

// Read-only Gmail gateway access to the info@ copies (POP import + Hostinger forwarder).
const GATEWAY = "https://connector-gateway.lovable.dev/google_mail";
export const MAILBOX_QUERY = "{to:info@jaydevassociates.com deliveredto:info@jaydevassociates.com}";

function headers() {
  const lovable = process.env["LOVABLE_API_KEY"], gmail = process.env["GOOGLE_MAIL_API_KEY"];
  if (!lovable || !gmail) throw new Error("Mailbox connection is not configured.");
  return { Authorization: `Bearer ${lovable}`, "X-Connection-Api-Key": gmail };
}

async function gmail<T>(path: string, params: Record<string, string> = {}): Promise<T> {
  const url = new URL(`${GATEWAY}/gmail/v1/users/me${path}`);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  const res = await fetch(url, { headers: headers() });
  if (!res.ok) { const body = await res.text(); console.error(`[mailbox] Gmail ${res.status}: ${body.slice(0, 300)}`); throw new Error(`Gmail request failed [${res.status}]`); }
  return res.json() as Promise<T>;
}

type ListResult = { messages?: { id: string }[]; nextPageToken?: string; resultSizeEstimate?: number };
type Meta = { id: string; internalDate?: string; payload?: { headers?: { name: string; value: string }[] } };

async function batchMetadata(ids: string[]): Promise<Meta[]> {
  if (!ids.length) return [];
  const boundary = `batch_${crypto.randomUUID()}`;
  const body = ids.map(id => `--${boundary}\r\nContent-Type: application/http\r\nContent-ID: <${id}>\r\n\r\nGET /gmail/v1/users/me/messages/${id}?format=metadata&metadataHeaders=From&metadataHeaders=To&metadataHeaders=Subject&metadataHeaders=Date&fields=id,internalDate,payload/headers\r\n\r\n`).join("") + `--${boundary}--`;
  const res = await fetch(`${GATEWAY}/batch/gmail/v1`, { method: "POST", headers: { ...headers(), "Content-Type": `multipart/mixed; boundary=${boundary}` }, body });
  const text = await res.text();
  if (!res.ok) { console.error(`[mailbox] Gmail batch ${res.status}: ${text.slice(0, 300)}`); throw new Error(`Gmail batch failed [${res.status}]`); }
  const responseBoundary = res.headers.get("content-type")?.match(/boundary=("?)([^";]+)\1/)?.[2];
  if (!responseBoundary) throw new Error("Unexpected Gmail batch response.");
  const out: Meta[] = [];
  for (const part of text.split(`--${responseBoundary}`)) {
    const status = part.match(/HTTP\/[\d.]+ (\d{3})/)?.[1];
    if (!status) continue;
    const json = part.slice(part.indexOf("{"), part.lastIndexOf("}") + 1);
    if (status !== "200") { console.error(`[mailbox] Gmail batch part ${status}`); continue; }
    out.push(JSON.parse(json) as Meta);
  }
  return out;
}

export async function listMailbox(page: number, since = "") {
  let token: string | undefined, list: ListResult = {};
  for (let i = 0; i <= page; i++) {
    const seconds = since ? Math.floor(new Date(since).getTime() / 1000) - 120 : 0;
    list = await gmail<ListResult>("/messages", { q: `${MAILBOX_QUERY}${seconds > 0 ? ` after:${seconds}` : ""}`, maxResults: String(MAILBOX_PAGE_SIZE), ...(token ? { pageToken: token } : {}) });
    token = list.nextPageToken;
    if (i < page && !token) return { emails: [], total: page * MAILBOX_PAGE_SIZE };
  }
  const metas = await batchMetadata((list.messages ?? []).map(m => m.id));
  const h = (m: Meta, n: string) => m.payload?.headers?.find(x => x.name.toLowerCase() === n.toLowerCase())?.value ?? "";
  const order = new Map((list.messages ?? []).map((m, i) => [m.id, i]));
  const emails = metas.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0)).map(m => ({
    id: m.id, from: h(m, "From"), to: h(m, "To").split(",").map(s => s.trim()).filter(Boolean), subject: h(m, "Subject") || "(No subject)",
    createdAt: m.internalDate ? new Date(Number(m.internalDate)).toISOString() : h(m, "Date"),
  }));
  const seen = page * MAILBOX_PAGE_SIZE + emails.length;
  const total = token ? Math.max(list.resultSizeEstimate ?? 0, seen + 1) : seen;
  return { emails, total };
}

export async function readMailbox(id: string) {
  const msg = await gmail<{ raw?: string }>(`/messages/${id}`, { format: "raw" });
  if (!msg.raw) throw new Error("This email is no longer available.");
  return PostalMime.parse(Buffer.from(msg.raw, "base64url"));
}
