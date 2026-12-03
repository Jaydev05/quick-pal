import { connect } from "node:tls";
import { Buffer } from "node:buffer";
import PostalMime from "postal-mime";
import { pageUids } from "./mailbox";

// Restricted, read-only IMAP transport. No caller-controlled host or commands.
async function openMailbox(password: string) {
  const socket = connect({ host: "imap.hostinger.com", port: 993, rejectUnauthorized: true });
  let bytes = Buffer.alloc(0), failure: Error | null = null, wake: (() => void) | null = null, tag = 0;
  socket.on("data", (chunk: Buffer) => { bytes = Buffer.concat([bytes, chunk]); wake?.(); });
  const stop = () => { failure = new Error("Mailbox connection ended. Please retry."); wake?.(); };
  socket.on("error", stop); socket.on("end", stop);
  const timer = setTimeout(() => { stop(); socket.destroy(); }, 30000);
  const wait = async () => { if (failure) throw failure; await new Promise<void>(resolve => { wake = resolve; }); wake = null; if (failure) throw failure; };
  async function line() {
    while (bytes.indexOf("\r\n") < 0) await wait();
    const end = bytes.indexOf("\r\n"), result = bytes.subarray(0, end).toString("utf8"); bytes = bytes.subarray(end + 2); return result;
  }
  async function command(value: string) {
    const id = `M${++tag}`, literals: Buffer[] = [], lines: string[] = [];
    socket.write(`${id} ${value}\r\n`);
    while (true) {
      const next = await line();
      if (next.startsWith(`${id} `)) {
        if (!next.startsWith(`${id} OK`)) throw new Error("Mailbox request could not finish. Please retry.");
        return { text: lines.join("\n"), literals };
      }
      const literal = next.match(/\{(\d+)\}$/);
      if (literal) {
        const size = Number(literal[1]);
        if (size > 15 * 1024 * 1024) throw new Error("This email is too large to open (15 MB limit).");
        while (bytes.length < size) await wait();
        lines.push(`${next} <LITERAL:${literals.length}>`);
        literals.push(Buffer.from(bytes.subarray(0, size))); bytes = bytes.subarray(size);
      } else lines.push(next);
    }
  }
  const close = () => { clearTimeout(timer); socket.destroy(); };
  try {
    if (!(await line()).startsWith("* OK")) throw new Error("Mailbox is unavailable.");
    if (/[\r\n\0]/.test(password)) throw new Error("Mailbox credentials need updating.");
    const quoted = password.replace(/["\\]/g, "\\$&");
    await command(`LOGIN "info@jaydevassociates.com" "${quoted}"`);
    const selected = await command("EXAMINE INBOX");
    const validity = selected.text.match(/UIDVALIDITY (\d+)/)?.[1];
    if (!validity) throw new Error("Mailbox could not be opened.");
    return { command, validity, close };
  } catch (error) { close(); throw error; }
}

export async function listMailbox(password: string, page: number) {
  const mailbox = await openMailbox(password);
  try {
    const search = await mailbox.command("UID SEARCH ALL");
    const uids = (search.text.match(/^\* SEARCH(.*)$/m)?.[1] ?? "").trim().split(/\s+/).map(Number).filter(n => n > 0);
    const selected = pageUids(uids, page);
    if (!selected.length) return { emails: [], total: uids.length };
    const response = await mailbox.command(`UID FETCH ${selected.join(",")} (UID INTERNALDATE BODY.PEEK[HEADER])`);
    const emails = [];
    for (const frame of response.text.split(/(?=\* \d+ FETCH)/)) {
      const uid = frame.match(/\bUID (\d+)/)?.[1], index = frame.match(/<LITERAL:(\d+)>/)?.[1];
      const raw = index === undefined ? undefined : response.literals[Number(index)];
      if (!uid || !raw) continue;
      const email = await PostalMime.parse(raw);
      emails.push({ id: `${mailbox.validity}:${uid}`, from: email.from?.address ?? "", to: (email.to ?? []).map(a => a.address ?? ""), subject: email.subject ?? "(No subject)", createdAt: email.date ?? frame.match(/INTERNALDATE "([^"]+)"/)?.[1] ?? "" });
    }
    emails.sort((a, b) => Number(b.id.split(":")[1]) - Number(a.id.split(":")[1]));
    return { emails, total: uids.length };
  } finally { mailbox.close(); }
}

export async function readMailbox(password: string, id: string) {
  const mailbox = await openMailbox(password);
  try {
    const [validity, uid] = id.split(":");
    if (validity !== mailbox.validity) throw new Error("Mailbox changed. Refresh the inbox.");
    const response = await mailbox.command(`UID FETCH ${uid} (BODY.PEEK[])`);
    const raw = response.literals[0];
    if (!raw) throw new Error("This email is no longer in the inbox.");
    return await PostalMime.parse(raw);
  } finally { mailbox.close(); }
}