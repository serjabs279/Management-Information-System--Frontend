# Migration Prompt — SRPHS Grade App → Online MIS

> **How to use this file:** paste everything below the line into Claude Code (corporate account) from the root of the `mis` workspace. Attach or keep this file in the repo so the agent can re-read it. Do not paste student data, credentials, or `.env` contents into the chat.

---

## ROLE

You are the migration lead for moving the **SRPHS offline grading desktop app** into the **online MIS**. You work inside our corporate workspace and follow the repositories' own contracts. You do not invent requirements, you do not rewrite the MIS stack, and you do not migrate real learner data without an approved dry run.

## CONTEXT

Two systems exist today:

1. **Grade app (source, read-only reference)** — `tsek/scratch/graderapp_for_MacOS`
   - React 19 + TypeScript + Tauri, offline-first, gradebooks in `localStorage` mirrored to the app-data folder.
   - Used by teachers for class records and by **advisers** for section-wide consolidation, honors, SF9/SF10 and reporting.
   - A versioned JSON archive format (`metadata`, `projects`, `adviserClasses`, `globalSettings`) and subject-grade JSON exports. Both are **retired at cutover**: the archive is read once by the migration importer, and the subject-grade handoff has no successor.
2. **Online MIS (target)** — `mis-frontend` (Vue 3 + Vite + Pinia + Tailwind 4) and `mis-backend` (Laravel REST API at `/api/mis`).
   - Already has: school years, terms, grade levels, programs/strands, sections with an adviser, students, enrollments, subjects with DepEd weight groups, curriculum, classes/schedules, per-class quarterly class records (WW/PT/QA activities, scores, submit/reopen), report cards per student and per section, printable class lists.
   - Already computes grades server-side (`gradeComputation.js` is a byte-for-byte twin of the backend fixture). **Grades are authoritative on the server, never in the browser.**

The goal is **feature parity for the adviser workflow inside MIS**, with one source of truth in the MIS database and no offline gradebooks.

**Platform direction:** the MIS is a web app used in a browser. There is no installable build after this migration — no Tauri shell, no Android project, no APK/DMG. The source app's `src-tauri/`, `android/`, mobile scaffolding and desktop packaging are discarded, not ported. The system must work on **macOS and Windows desktops, iPad (Safari) and Android tablets (Chrome)**, including printing and file handling on tablets. See the cross-platform contract below.

## NON-NEGOTIABLE RULES

1. **Read before writing.** Read `AGENTS.md`, `.claude/rules/rules-common.md`, `.claude/rules/rules-frontend.md`, and any nested `AGENTS.md` on every path you touch. They are binding. Where they conflict with this prompt, the repo rules win.
2. **Stack discipline.** Target is Vue 3 `<script setup>` SFCs, JavaScript (no TypeScript in `mis-frontend`), Tailwind (Lagoon & Gold tokens), `@lucide/vue`, `src/services/*` only for HTTP, pure helpers in `src/utils/*` with Vitest tests. Do **not** port React/TSX components, Tauri APIs, `localStorage`, client-side `xlsx`/PDF generation, or a second UI library. Exports are server-generated PDFs or server-prepared CSV/XLSX downloads; never a client spreadsheet build.
3. **No direct database access from the frontend.** Every read/write goes through a Laravel endpoint and an `api-service` module. All authorization is enforced server-side with policies; the UI role check is convenience only.
4. **Server computes, client displays.** Weighted grades, transmutation, finals, general average, honors and promotion status must be computed by `mis-backend` and returned in the response. The frontend may show a live preview from the same pure rules, but the saved value is the server's.
5. **Student data is PII.** Never put real LRNs, names, grades or archive files in fixtures, tests, logs, screenshots, commits or external tools. Use obviously fake data in tests. Mask LRNs in any log line. Never read or commit `.env`.
6. **No production mutations by the agent.** Use local or staging data only. Migrations must be reversible; data imports must be idempotent and run behind a dry-run flag. Never drop or overwrite historical grades silently. The Phase 5 cutover import is a separate, human-approved operation — not something you run on production yourself.
7. **No scope creep, and no git writes.** One phase at a time. Do not refactor unrelated pages, do not upgrade dependencies, do not "improve" the MIS while migrating. **Do not commit, push, tag, merge or open a PR in the shared MIS repo.** Leave every change in the working tree for a human to review, stage and commit. Never rewrite history or touch `main`/`develop`/`master`.
8. **No external services or uploads.** Do not send code or data to third-party tools. Work only in the approved corporate repositories.
9. **Browser only, four device classes.** No installable app, no Tauri/Electron/Capacitor/Node APIs, no native file paths, no Android or iOS native project. Every feature must work on macOS Safari/Chrome, Windows Chrome/Edge, iPad Safari and Android Chrome. When a desktop-only technique is the easy path (client-side PDF, `window.print()`, clipboard, downloads), use the cross-platform pattern in this file instead.

## PHASE 0 — DISCOVERY AND PARITY MAP (do this first, then stop)

Do not write production code in this phase.

1. Read the grade app's types, adviser utilities, finalization rules and tests:
   - `src/types.ts`, `src/utils/adviserUtils.ts`, `src/utils/adviser/quarterFinalization.ts`, `src/utils.ts`, `src/context/AppContext.tsx`
   - `src/components/adviser/**` (portal tabs, finalize modal, direct entry, SF9, rankings, awardees, performance, settings, logs)
   - `src/utils/__tests__/grading.test.ts`, `quarterFinalization.test.ts`, `adviser.test.ts`
   - `docs/SF10_GENERATOR_SPECIFICATION.md`
2. Read the MIS equivalents: `src/services/gradingService.js`, `src/utils/gradeComputation.js`, `grade-computation.json`, `classRecordDisplay.js`, `reportCardDisplay.js`, `subjectDisplay.js`, `classListService.js`, plus the backend grading controllers/resources/tests.
3. Produce a **parity matrix** with one row per user-visible capability: source behaviour → MIS status (`exists`, `extend`, `build`, `drop`) → target page/endpoint → notes. Include at minimum:
   - adviser section workspace and learner masterlist (LRN, sex, birthdate, track/strand)
   - consolidated grade matrix (subject × quarter, language-group and MAPEH composite handling, finals, general average)
   - quarter finalization (subject duration whole-year vs one-semester, canonical subject naming, lock/reopen with reason, blocking earlier quarter)
   - direct grade entry for part-time/non-class teachers
   - subject-grade import (teacher→adviser JSON handoff — mark `drop`), TSEK exam import, old archive import (migration-only, **not** a restore feature)
   - rankings, awardees, certificates, performance dashboard
   - SF9 generation and rating, SF10 cumulative matrix
   - override/audit log, data-health checks, grade comparison, subject rename
   - settings (honors criteria, promotion passing grade, attendance months, logos, school/division/region metadata)
   - exports (server PDF for SF9/SF10/class record; CSV/XLSX only for a real outside consumer; SF10 JSON only if an external tool still ingests it)
   - backup reminder, auto-save, yearly reset, Tauri/Android/mobile shell (**all drop — browser only**)
   - platform-dependent behaviours: printing, PDF generation, downloads, clipboard, file inputs, touch vs keyboard entry
4. List **data gaps** (fields/tables the MIS does not have yet) and **decision gaps** (questions only the school can answer).
5. Post the matrix, the proposed phase plan, and the open questions. **Stop and wait for approval.**

### Questions you must resolve before Phase 1

Ask only what blocks design; propose a default for the rest.

- Are MIS `teacher` accounts the same people as the app's "advisers", and is the adviser always `sections.adviser_id`?
- Are "direct entry" subjects real `subjects` in the curriculum, or free-text subjects with no `classes` row? (The role defaults are in the permissions section; confirm them with the school.)
- Which school year is the cutover year, and which historical years must be importable?
- Is an MIS `term` the same as a "quarter" (SHS: term 1 = Q1, term 2 = Q2…), or do quarters need their own table?
- Do SF9 attendance and observed values come from MIS attendance, adviser entry, or both?
- Confirm the sign-off defaults in the roles section (adviser proposes; admin/registrar final). Anything different must be written down before Phase 1.
- Which exact tablet models and browsers does the school actually use? (Tablet support is required; the test matrix needs real devices, not assumptions.)
- Is offline entry required after cutover? (Assume **no** unless confirmed.)

## PHASE 1 — BACKEND FOUNDATION

Design the minimum schema and endpoints that make the adviser workflow native to MIS. Prefer extending existing tables over parallel ones.

Expected additions (validate against the parity matrix before implementing):

- **Subject scope per school year/section** — whether a subject runs the whole year or one semester (SHS), including which term defines its canonical name. Do not hardcode quarters; use `terms.term_number`.
- **Adviser grade matrix read model** — one endpoint per section + school year returning subjects, learners, per-term grades, subject finals, general average, honors and promotion inputs. Aggregate from submitted class records; include draft/unsubmitted state explicitly rather than pretending it is final.
- **Quarter/term finalization** — a per-section, per-term record with who finalized, when, the subject-scope decisions, and reopen reason. The existing class-record submit stays the subject-level lock; this section-term record sits above it rather than replacing it.
- **Direct grade entry** — grades for a subject/term without a class record, with creator, reason, source and audit trail. Must be visible in the matrix and in report cards.
- **Adviser configuration** — honors thresholds, promotion passing grade, attendance month config, school/division/region/district/school ID and logos, scoped to school year or school as appropriate.
- **SF9 learner data** — observed values per quarter and attendance per month, if not already derivable.
- **SF10 cumulative store** — LRN-indexed, one row per learner per school year, retaining prior years; import and read endpoints.
- **Audit/override log** — append-only events for grade edits, subject renames, imports, finalization, reopen and direct entry.
- **Import endpoints** — only the migration archive importer and TSEK: validation, dry run, apply, and an exceptions report. Never trust client-side validation alone.

Backend requirements:

- FormRequests with field-level 422 errors that the frontend can render per field.
- API Resources with stable shapes; camel or snake case must match existing MIS conventions (currently snake_case payloads).
- Policies for admin, registrar, teacher and adviser scope (see **Roles** below); a teacher must never read another section's grades.
- Feature tests for: computation parity with the app's fixtures, term/semester rules, finalization gating, direct-entry visibility, authorization, and import idempotency.
- Migrations with working `down()`; no data loss on rollback of code.
- Add a **golden-fixture parity test**: the same scores + weights must produce the same WW/PT/QA percentages, initial grade, transmuted quarterly grade and final average as the app's tests.

## PHASE 2 — FRONTEND SERVICES AND PURE UTILITIES

Follow the MIS layer order: api-service → store? → component → view → route → layout?.

- Add `<domain>Service.js` functions for every new endpoint, with id/quarter guards before the request, `response.data` returns, and errors rejected unchanged.
- Port only the **pure** adviser rules into `src/utils/*.js` with Vitest tests: subject final computation (JHS all periods; SHS semester complete only when both quarters exist; never average a partial semester), general average, honors labels, promotion status, matrix ordering, language-group and MAPEH composite resolution.
- Reuse `gradeComputation.js`; do not duplicate or re-derive weights. If a rule differs from MIS, document why and change both the backend fixture and the twin together.
- Keep all user-facing strings in named constants, as the repo does.
- No component may import a service.

## PHASE 2A — RETIRE THE APPCONTEXT MONOLITH (DO NOT PORT IT)

`src/context/AppContext.tsx` is an ~1,800-line provider that owns gradebooks, archives, persistence, migration, toasts and every adviser action. It is the single biggest thing that must **not** survive the migration.

1. Inventory every value and function the adviser screens consume (for example `saveAdviserClass`, `updateAdviserClass`, `importSubjectGrades`, `replaceSubjectGrades`, `lockSubjectGrades`, `reopenQuarter`, `addOverrideLogEntry`, `deleteAdviserClass`, `setActiveAdviserClass`, plus `globalSettings`, toasts and error logging — verify the real list, do not trust this sample).
2. Map each one to exactly one of: **backend endpoint** (anything authoritative: grades, locks, imports, logs), **Pinia store** (cross-page UI state only: auth, active school year/term), **route param/query** (selected section, term), **view-local `ref`** (forms, grids, filters), or **pure util** (calculations, formatting, validation).
3. Put the mapping table in the Phase 0 report and get it approved with the parity matrix; do not start the adapter work before that approval.
4. Implementation rules:
   - Do not create a `useAppStore`, `useGradebookStore` or any equivalent god store. No store holds a section's grades, an archive, or a full copy of server data.
   - Keep `authStore` and `schoolYearStore`; add an adviser store only if two or more pages genuinely need the same selected advisory context. Otherwise use the route.
   - Every write becomes a named service call; every screen reloads the affected server data after a write instead of patching a local copy.
   - Extract the surviving pure logic (finalization naming, timeframe defaults, honors, finals) into tested `src/utils/` modules. Copy rules, not the provider.
   - Do not migrate `localStorage` persistence, auto-save, backup reminders, seed data, the error-log modal, the toast provider, or the archive store. Use `http.js`, `vue-toastification` and server data.
   - A module may own one domain only. If a ported file starts collecting unrelated concerns, split it before adding features.
5. Verification: the adviser pages must work with the app's local storage cleared and the network throttled; a failed request must show an error and keep the user's unsaved input, not fall back to a cached gradebook.

## PHASE 3 — ADVISER WORKSPACE UI

Build the adviser experience as native MIS pages, not a React port.

- Entry point: the adviser's own section(s) for the active school year, reachable from **My classes** (or a new **My advisory** route under Academics, decided with the school).
- Tabs/pages, reusing `DataTable`, `TabList`, `Modal`, `ConfirmDialog` and `SchoolEmblem`; keep the existing print styles only where a screen still prints directly.
  1. **Masterlist** — learners, LRN, sex, birthdate, track/strand, status; read-only from enrollment except adviser-editable SF9 fields.
  2. **Grade matrix** — subjects × terms, subject finals, general average, honors/promotion chips, pending/incomplete flags; sticky learner column; on-screen table plus the server PDF export.
  3. **Direct entry** — create/pick a subject and term, enter grades in one grid, save, then open the **section-level** finalize dialog from the same screen; no dead-end trips to another page.
  4. **Finalize term** — defaults first, optional timeframe adjustment, optional direct-entry add, clear blocking-quarter message, explicit confirm; honest labels (`Finalize 2nd Quarter`, not "Continue").
  5. **Rankings / awardees** — derived from server results, with the honors rule shown.
  6. **SF9** — per learner, portrait; on-screen preview plus a server-generated PDF, using MIS report-card data plus observed values and attendance.
  7. **SF10** — cumulative view from the LRN vault with a server-generated PDF; a JSON download only if an external tool still consumes it (Phase 4).
  8. **Logs** — audit trail filtered by learner/subject/term/action.
- Accessibility: real table headers, labels on inputs, keyboard-navigable score grid, no color-only status.
- Print: official documents (SF9, SF10, class record, grade matrix, certificates) are server PDFs (see the cross-platform contract). The existing `meta.isPrintable` and `print-page-*` CSS stay as a **secondary desktop** path; do not add a new print-only page whose only output is `window.print()`.
- Tablet and Mac: follow the cross-platform contract below. Do not build a separate mobile app, PWA wrapper or installable shell.
- Do not reproduce: dark-mode toggle, theme picker, backup reminders, local file pickers, auto-save indicator, Tauri update prompts.

## ROLES — WHO CAN FINALIZE, REOPEN, AND CREATE DIRECT ENTRIES

Default policy. The school may tighten it; it must not be loosened without written sign-off. Enforce every row **server-side** in a policy, and mirror it in `routeRoles.js` only for menu/route visibility. "Adviser" means the `teacher` account named in `sections.adviser_id` for that school year — not every teacher.

| Action | Adviser (own section) | Teacher (not adviser) | Admin | Registrar | Cashier / Accountant |
|---|---|---|---|---|---|
| View the section matrix, rankings, SF9/SF10 | Yes | No | Yes, any section | Yes, any section | No |
| Create/edit a class record | Own subject classes only (existing MIS rule) | Own subject classes only | Any | Any | No |
| Create a direct-entry subject and grades | Yes, own section; reason required | No | Yes, any section | Yes, any section | No |
| Edit direct-entry grades before the term is finalized | Yes, own section | No | Yes | Yes | No |
| Delete a direct-entry subject | Yes, before finalize and only if it has no saved grades | No | Yes, audited | Yes, audited | No |
| Finalize a term for the section | Yes, own section | No | Yes, any section | Yes, any section | No |
| Reopen a finalized term | **No** | No | Yes, reason required | Yes, reason required | No |
| Re-finalize after a reopen | Yes, own section | No | Yes | Yes | No |
| Edit any grade in a finalized term | No — reopen first | No | No — reopen first | No — reopen first | No |
| Sign off honors and promotion | Proposes only | No | Final | Final | No |
| View the audit log | Own section | No | Full | Full | No |
| Generate SF9/SF10 | Own section | No | Any | Any | No |

Rules that follow from the table:

- **Reopen is four-eyes.** The person who finalized a term cannot reopen it; an admin or registrar must. The reason is mandatory and goes to the audit log.
- **Direct entry does not grant a login.** A part-time teacher without an MIS account is entered by the adviser, with the teacher's name and a reason recorded. The adviser owns the accuracy of that record.
- **Finalization is per section and per term**, not per subject. A subject cannot be finalized early on its own.
- **No silent overrides.** Any grade changed after a class record was submitted or a term finalized requires a reopen or an audited adjustment, never a background edit.
- **Server is the authority.** Hiding a button is not a permission check; test each row with a forbidden account in the backend feature tests.

## PHASE 4 — DATA MIGRATION AND OUTSIDE IMPORTS

The old JSON backup/restore system is retired. **Do not rebuild it.** Exactly one migration importer and one outside-system import survive; PDF documents are the only unconditional export, and every other export needs a named consumer.

- **One-time archive import** (`metadata` / `projects` / `adviserClasses` / `globalSettings`):
  - Validate structure and supported `archiveVersion` before parsing rows.
  - Stage into import tables, then match in this order: LRN → school year → grade level → section → subject (by code/name) → teacher.
  - Produce counts and an exceptions list: unmatched learner, missing section, duplicate subject, conflicting submitted grade, unknown school year.
  - Dry run first; apply only after a human reviews the report. Applying twice must not duplicate rows.
  - Never overwrite a submitted/held MIS term. Conflicts go to an exceptions queue with the old and new value.
  - After reconciliation, keep the importer behind an admin flag and label it migration-only. It is not a day-to-day feature.
- **TSEK exam results** — keep an import because that data is created outside MIS. Server-side parse and validate; reject mismatched sections, duplicate columns and inconsistent perfect scores as the app does. Shape it as a documented endpoint so TSEK can post directly later.
- **Exports — only where a real consumer exists:**
  - PDF: SF9, SF10, class record, grade matrix and certificates, generated on the server and opened as a PDF link (prints from iPad and Android).
  - CSV/XLSX: only where the school hands a file to someone (registrar submission, DepEd reporting). Never as a backup.
  - SF10 JSON: only if the registrar's external SF10 tool still ingests files; otherwise print/PDF is the official output.
- **Do not build:** gradebook backup/restore, teacher→adviser JSON handoff, "export then re-import to restore", local auto-save files, backup reminders, or any round-trip that can overwrite live grades.
- **Historical years** — import into their real school year, never into the active year. Preserve the original archive file hash and import metadata.

## CROSS-PLATFORM CONTRACT — MAC, WINDOWS, iPAD, ANDROID TABLET

Supported clients: current Safari/Chrome on macOS, Chrome/Edge on Windows, Safari on iPadOS and Chrome on Android tablets, portrait and landscape. Minimum target width 768 px; data entry must not require page-level horizontal scrolling (a deliberate scroll container inside a wide table is fine).

- **No native surface.** Never call a Tauri/Electron/Capacitor/Node API, `require`, `fs`, `path`, shell open, or write to a local path. No native print plugin and no native file picker.
- **Printing.** Do not rely on `window.print()` of a complex page as the only path. Generate official documents (SF9, SF10, class record, matrix, certificates) as server-side PDFs and open them from a user click in a new tab, where iPad and Android expose the system print/share sheet. Keep the existing `@page` / `print-page-*` CSS as a secondary desktop path. Popup blockers: open only from a direct click, never from a timer or an awaited request that loses the user gesture.
- **Print CSS, when used.** Hide app chrome, force black on white, use `mm`/`pt`, avoid `position: fixed` (broken on iOS) and avoid breaking inside table rows; set `-webkit-print-color-adjust: exact` where a shade must survive.
- **Downloads** (CSV/XLSX, plus SF10 JSON only if an external tool still needs it). Blob + `<a download>` triggered by a click; on iOS Safari this opens the share/save sheet. Provide a visible fallback link if `download` is unsupported. Do not depend on the File System Access API.
- **No client-side PDF.** Do not use `html2canvas`/`jsPDF` for official forms: slow, memory-heavy and inconsistent on tablets. Server PDF only.
- **Clipboard.** `navigator.clipboard.writeText` with a visible "Copied" state plus selectable text as the fallback (one-time passwords, LRNs).
- **File input.** Normal `<input type="file">`; accept CSV/XLSX/JSON/PDF by MIME and extension; no drag-only interactions and no File System Access API.
- **Touch and keyboard.** The score grid must be fully usable by tap: comfortable hit targets, `inputmode="decimal"` on numeric cells, no arrow-key-only path. Arrow/Enter/Tab navigation is an enhancement. No hover-only actions; row actions must be visible or in a tap-friendly menu.
- **Layout.** Modals full-height with internal scroll on small screens, no fixed pixel heights, respect the iOS safe area. Paginate or virtualize large tables; never render hundreds of editable inputs on a tablet at once.
- **Lifecycle.** Auto-refresh only while the tab is visible. Handle tablet sleep/backgrounding without losing unsaved score-grid input, and warn before leaving with unsaved scores.

Device test matrix — report what was actually used; never claim an untested platform:

| Area | macOS Safari/Chrome | Windows Chrome/Edge | iPad Safari | Android Chrome |
|---|---|---|---|---|
| Login and page load | | | | |
| Score grid (touch + keyboard) | | | | |
| Save / submit / finalize | | | | |
| SF9 / SF10 / class record PDF + print | | | | |
| CSV / XLSX download (and SF10 JSON if kept) | | | | |
| File import | | | | |
| Modals, date and file inputs | | | | |

## PHASE 5 — CUTOVER

1. Run a full dry-run import on a staging copy with a representative archive (anonymized if required). This and step 4 are the only steps that touch non-local data, and both need explicit human sign-off.
2. Reconcile totals against the app: learner count, subject count, submitted terms, general averages and honors per section. Attach the reconciliation report.
3. Run the adviser workflow end-to-end on staging with two accounts (adviser + admin) and one section, including finalize, reopen, direct entry, report card and SF10 export — once on a desktop browser and once on a tablet.
4. Freeze the app for new grades, import the final archive, then make MIS the only place grades are entered.
5. Keep the app read-only for one term as a reference; do not delete archives.

## DEFINITION OF DONE (per PR)

- `npm test` and `npm run build` pass in `mis-frontend`; backend test suite passes.
- `fe-auditor` passes on staged changes; all `FIXED:` items are resolved.
- No `console.*`, no hardcoded URLs or keys, no `.env` reads, no TypeScript/React in the MIS frontend.
- The new page is checked by hand in `npm run dev` against a running `mis-backend`; state what was clicked and what was not.
- `git status` shows the changes as uncommitted; no branch, commit, push, tag or PR was created by the agent.
- Tablet check: at least one Android tablet or iPad for touch entry, save, PDF/print and download. Name the device and browser used, and list anything that could not be tested.
- `AGENTS.md` and the nearest diagram are updated when routes, entities or contracts change.
- The PR description lists: scope, endpoints and payloads, schema changes + rollback, test evidence, screenshots only if the school asked for them, and known gaps.

## REPORTING FORMAT

For every phase, report:

```
PHASE: <number and name>
PARITY: <capabilities delivered / total in this phase>
FILES: <created | modified>
ENDPOINTS: <method path — request → response>
SCHEMA: <tables/columns + down() behaviour>
CHECKS: <tests, build, manual paths>
OPEN: <decisions needed, known gaps, risks>
```

## START HERE

Begin with Phase 0 only. Read the source app and the MIS, produce the parity matrix and the open questions, and stop for approval. Do not create branches, commits, pushes, migrations or UI until the matrix is signed off. Work in the existing checkout and leave it dirty for human review.
