import { describe, expect, it, vi } from "vitest";

const connection = vi.hoisted(() => ({ commands: [] as string[], close: vi.fn() }));
vi.mock("./mailbox-transport.server", () => ({
  connectMailboxTransport: async () => {
    let input: ReadableStreamDefaultController<Uint8Array>;
    const readable = new ReadableStream<Uint8Array>({ start(controller) { input = controller; controller.enqueue(new TextEncoder().encode("* OK Ready\r\n")); } });
    return {
      readable,
      close: connection.close,
      write: async (bytes: Uint8Array) => {
        const command = new TextDecoder().decode(bytes);
        const tag = command.split(" ")[0];
        // Do not retain passwords, even in test instrumentation.
        connection.commands.push(command.includes(" LOGIN ") ? "LOGIN" : command.trim());
        let response = `${tag} OK completed\r\n`;
        if (command.includes("EXAMINE")) response = `* OK [UIDVALIDITY 123]\r\n${response}`;
        if (command.includes("SEARCH")) response = `* SEARCH 1 2\r\n${response}`;
        if (command.includes("FETCH")) {
          const message = "From: Candidate <candidate@example.com>\r\nSubject: Resume\r\n\r\nCandidate resume";
          const size = new TextEncoder().encode(message).length;
          response = `* 2 FETCH (UID 2 BODY[] {${size}}\r\n${message})\r\n${response}`;
        }
        // Split across lines/literals to reproduce streamed native-socket reads.
        const encoded = new TextEncoder().encode(response);
        input.enqueue(encoded.slice(0, 7));
        input.enqueue(encoded.slice(7));
      },
    };
  },
}));

import { listMailbox, readMailbox } from "./mailbox.server";

describe("mailbox streamed protocol", () => {
  it("lists message headers using a read-only mailbox and closes the connection", async () => {
    connection.commands = [];
    connection.close.mockClear();
    const result = await listMailbox("test-only-password", 0);
    expect(result.total).toBe(2);
    expect(result.emails[0]?.id).toBe("123:2");
    expect(result.emails[0]?.subject).toBe("Resume");
    expect(connection.commands).toContain("M2 EXAMINE INBOX");
    expect(connection.commands).toContain("M4 UID FETCH 2,1 (UID INTERNALDATE BODY.PEEK[HEADER])");
    expect(connection.close).toHaveBeenCalledOnce();
  });
  it("opens existing message bodies without marking emails as read", async () => {
    connection.commands = [];
    const email = await readMailbox("test-only-password", "123:2");
    expect(email.text?.trim()).toBe("Candidate resume");
    expect(connection.commands).toContain("M3 UID FETCH 2 (BODY.PEEK[])");
  });
});