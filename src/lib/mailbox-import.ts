import { candidateSchema, type DeskCandidateInput } from "./desk";
import type { MailboxMessage } from "./mailbox";

export type ImportProgress = { checked: number; imported: number; duplicates: number; excluded: number; failed: number; withoutResume: number; current: string; running: boolean; cancelled: boolean; errors: string[] };
export const emptyImportProgress = (): ImportProgress => ({ checked: 0, imported: 0, duplicates: 0, excluded: 0, failed: 0, withoutResume: 0, current: "", running: true, cancelled: false, errors: [] });

export function emailResumeCandidate(extracted: DeskCandidateInput, filename: string, hash: string) {
  const missingName = !extracted.full_name.trim();
  return candidateSchema.parse({ ...extracted,
    full_name: missingName ? (filename.replace(/\.(pdf|docx|doc)$/i, "").trim().slice(0, 120) || "Unnamed candidate") : extracted.full_name,
    file_hash: hash, resume_name: filename, source: "Email", processing_status: "Needs review",
    notes: missingName ? [extracted.notes, "Name could not be extracted; displayed name is the attachment filename. Review candidate details."].filter(Boolean).join("\n") : extracted.notes,
  });
}

type ImportDependencies = {
  page: (page: number) => Promise<MailboxMessage[]>;
  attachments: (id: string) => Promise<{ index: number; name: string; resume: boolean }[]>;
  importFile: (id: string, index: number, message: MailboxMessage) => Promise<"imported" | "duplicate" | "excluded">;
  completed?: Set<string>;
  complete?: (id: string) => Promise<void>;
  stopped: () => boolean;
  update: (progress: ImportProgress) => void;
};

// Sequential work keeps PDF/OCR memory bounded; empty pages, not Gmail estimates, end the scan.
export async function importMailboxResumes(deps: ImportDependencies) {
  const state = emptyImportProgress(), seen = new Set<string>();
  const publish = () => deps.update({ ...state, errors: [...state.errors] });
  const failure = (label: string) => { state.failed++; if (state.errors.length < 20) state.errors.push(label); };
  publish();
  try {
    for (let page = 0; !deps.stopped(); page++) {
      const messages = await deps.page(page);
      if (!messages.length) break;
      let fresh = false;
      for (const message of messages) {
        if (deps.stopped()) break;
        if (seen.has(message.id)) continue;
        seen.add(message.id); fresh = true;
        if (deps.completed?.has(message.id)) continue;
        state.current = message.subject; publish();
        const failuresBefore = state.failed;
        try {
          const files = (await deps.attachments(message.id)).filter(file => file.resume);
          if (!files.length) state.withoutResume++;
          for (const file of files) {
            if (deps.stopped()) break;
            state.current = file.name; publish();
            try {
              const result = await deps.importFile(message.id, file.index, message);
              if (result === "duplicate") state.duplicates++; else if (result === "excluded") state.excluded++; else state.imported++;
            } catch { failure(file.name); }
            publish();
          }
        } catch { failure(message.subject); }
        if (!deps.stopped() && state.failed === failuresBefore) {
          try { await deps.complete?.(message.id); } catch { failure(message.subject); }
        }
        state.checked++; publish();
      }
      if (!fresh) break;
    }
  } catch (error) {
    failure("Mailbox scan interrupted. Run import again to check remaining emails.");
    throw error;
  } finally {
    state.running = false; state.cancelled = deps.stopped(); state.current = ""; publish();
  }
  return state;
}