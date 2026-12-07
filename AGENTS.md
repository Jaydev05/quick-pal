<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Keep the About page's MCA and Udyam registration documents as labelled, redacted CDN website copies; their originals contain sensitive or outdated details, while the ISO certificate is displayed from the supplied original.
- Send application emails only through authenticated TanStack server functions using the linked Resend gateway; status changes and email delivery are recorded with event-based idempotency so the database update remains successful if delivery fails.
- Read registered candidate accounts for the admin directory only through an admin-authorized server function; authentication records must never be queried from browser code.
- Keep professional safety education on the dedicated `/courses` public route; Jaydev Associates remains the primary brand and the training institute is shown only by its supplied logo and MSME registration number.
- Keep WhatsApp job-alert group links in one shared list for the home section and floating menu, so future groups appear in both places.
- Use a shared resume upload and profile-field flow for profile/application forms; authenticated analysis reads only the caller's private resume and fills empty editable fields.
- Extract PDF resumes through streamed Lovable AI Responses and DOCX via browser-safe text extraction; legacy DOC retains manual upload support because binary conversion is unavailable in the server runtime.
- Store professional summaries in existing profiles and AI access pauses in server-only service state, so candidate visibility stays consistent and blocked requests do not repeat.
- Store interview email snapshots in existing admin activity records and read through an admin-authorized server function; acceptance never implies confirmed delivery.
- Staff authorization uses effective database role helpers: main-admin permissions require a verified OTP session, and recruiter permissions require active employee access without a pending password change. Server functions must use assertStaff before privileged reads; raw role rows are not authorization.
- Staff credentials are generated and emailed server-side, never persisted in logs; employee management lives in the existing admin console and staff login reuses /auth.
- Super-admin composed emails use a shared escaped brand template and authenticated Resend functions; claim each send with an audit-row UUID before delivery so duplicate submissions cannot send twice. Receiving reads stay super-admin-only and never change mailbox DNS automatically.
- Public SEO metadata, canonicals, and structured data belong in leaf route head(); include only public routes in the router-derived sitemap and public/llms.txt, and derive job markup only from public listing fields. Keep sitemap inventory router-derived, paginate session-free public job reads with the listing filters, exclude private subtrees, and omit lastmod unless an authoritative page-specific timestamp exists, so crawlers receive accurate public content only.
- The /crm workspace (with /desk redirecting to it) is an independent CRM module with OTP-verified main-admin checks on every server function, matching RLS and a separate private resume bucket, because existing staff-readable candidate storage must not expose desk records. Local PDF/DOCX text extraction and scanned-PDF OCR preserve original searchable content; extraction is reviewable and cached by file hash to avoid paid or repeated processing. Call inserts atomically create follow-ups and all record changes retain an audit trail.

- CRM reuses existing private desk candidate/item tables and storage; company records extend it additively, and its four visible work areas keep resume and candidate records unified without changing public recruitment flows.
- CRM resume corrections use authenticated single-record Groq calls and content-version audit markers to avoid repeat costs; patch only professional fields with normalized identity keys, retain placement data, and reject concurrent edits. Preview record-authorized private files as temporary browser blobs through a server-only storage download so signing proxies and popup tabs cannot break previews.
- Serve public job posters through a server function that confirms the job is public and open before issuing a temporary link; keep direct storage reads staff-scoped to prevent arbitrary file downloads while preserving public listings.
- Keep website brand rendering and organization/share metadata on the same CDN logo pointer; derive square public favicons from its emblem so small icons remain legible.
- Read the private mailbox through OTP-verified main-admin server functions via the Gmail connector gateway (Hostinger POP import + forwarder copy info@ mail into Gmail), because Cloudflare Workers cannot open sockets to Hostinger IMAP behind Cloudflare IPs; keep bodies ephemeral, paginate, read-only, and reuse private CRM extraction and duplicate checks for imports.
- Mailbox intake runs sequentially in the open administrator mailbox or CRM; persist per-file results and completed scans in private desk_activity records, use overlapping received-time cursors, classify/review candidates with Groq before saving, and retain uncertain documents for manual retry rather than inventing identities. Email candidate creation dates reflect received time so newest arrivals sort first; authenticated direct-record links resolve duplicate/search ambiguity.
