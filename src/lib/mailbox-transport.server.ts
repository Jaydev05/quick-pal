import { Buffer } from "node:buffer";

export interface MailboxTransport {
  readable: ReadableStream<Uint8Array>;
  write: (data: Uint8Array) => Promise<void>;
  close: () => void;
}

async function edgeTransport(): Promise<MailboxTransport> {
  const { connect } = await import("cloudflare:sockets");
  const socket = connect({ hostname: "imap.hostinger.com", port: 993 }, { secureTransport: "on" });
  const writer = socket.writable.getWriter();
  // Handle both connection and shutdown rejection without exposing credentials.
  void socket.closed.catch(() => {});
  return {
    readable: socket.readable,
    write: async data => { await writer.write(data); },
    close: () => { void socket.close().catch(() => {}); },
  };
}

async function nodeTransport(): Promise<MailboxTransport> {
  const { connect } = await import("node:tls");
  const socket = connect({ host: "imap.hostinger.com", port: 993, rejectUnauthorized: true });
  const readable = new ReadableStream<Uint8Array>({
    start(controller) {
      let ended = false;
      socket.on("data", (chunk: Buffer) => { if (!ended) controller.enqueue(chunk); });
      socket.on("error", () => { if (!ended) { ended = true; controller.error(new Error("Mailbox connection failed.")); } });
      socket.on("close", () => { if (!ended) { ended = true; controller.close(); } });
    },
    cancel() { socket.destroy(); },
  });
  return {
    readable,
    write: data => new Promise<void>((resolve, reject) => {
      socket.write(data, error => { if (error) reject(new Error("Mailbox write failed.")); else resolve(); });
    }),
    close: () => { socket.destroy(); },
  };
}

export function connectMailboxTransport(
  runtime = globalThis.navigator?.userAgent,
  connectors = { edge: edgeTransport, node: nodeTransport },
): Promise<MailboxTransport> {
  // Never fall back to unsupported Node sockets if a live connection fails.
  return runtime === "Cloudflare-Workers" ? connectors.edge() : connectors.node();
}