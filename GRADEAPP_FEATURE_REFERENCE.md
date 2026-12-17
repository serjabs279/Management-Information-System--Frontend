# SRPHS GradeApp (macOS) — Feature Reference for MIS Replication

**Purpose.** This document describes every user-facing feature of the offline SRPHS GradeApp, so another AI IDE can rebuild those features inside the online MIS (Vue 3 frontend + Laravel backend).

**Source of truth.** Repository `serjabs279/graderapp_for_MacOS`, local copy `tsek/scratch/graderapp_for_MacOS`, version 2.0.6, read on 2026-12-14. The features below were read from the source code, not from a manual.

**How the document is split.**

| Part | Covers | Who uses it |
|---|---|---|
| Part 0 | The shared shell, storage, settings and grade math used by both sides | both |
| Part A | **Teacher grading side** — the subject teacher's gradebook | subject teachers |
| Part B | **Adviser workstation** — the adviser's class consolidation and reports | class advisers |
| Part C | File contracts the two sides exchange | both, plus importers |
| Part D | Replication map: where each feature belongs in the MIS | the MIS build team |
| Part E | Acceptance checklists | QA |
| Part F | Limits and cautions | all |

The app has **no server, no login roles and no database**. It keeps everything in the browser's `localStorage`, mirrored to the Tauri app-data folder. Part D says which parts must change in the MIS and which parts stay as rules.

---

# PART 0 — SHARED SHELL AND ENGINE

## 0.1 Entry and workspace selection

The user logs in, then lands on a **portal selector** with two large cards:

| Card | Badge | Opens | Summary line on the card |
|---|---|---|---|
| Grading Hub | "Subject teachers" | Teacher grading side | JHS 7–10 and SHS 11–12; written works, performance tasks, quarterly exams; DepEd transmutation (2015 and 2027) and mastery reassessment |
| Adviser Portal | "Class advisers" | Adviser workstation | SF-9 report cards, honors and rankings, direct grade entry and overrides |

Each card shows live counts: active classes and enrolled students (Grading Hub), advisory sections and advisees (Adviser Portal).

The same screen shows:

- **Data health button** — shield icon with "Data Healthy" / "N warning(s)" / "N Corruption Issue(s)". Red glow for critical issues, amber for warnings. Opens the Data Health dialog.
- **Offline storage meter** — total localStorage bytes against a 5 MB estimate, split into four categories: grading projects, adviser portal, settings and logos, system cache/auth. Status chip: Storage Healthy / Moderate / High (below 50%, 50–80%, above 80%).
- **Tools row** — System Settings, System Manual.
- Signed-in user name, school logo, school name, date, and active school year badge (e.g. "SY 2026-2027").

**Rule to replicate:** the two workspaces are separate products that share one student identity (`LRN`). A teacher never sees adviser data and an adviser never edits a teacher's raw scores.

## 0.2 Authentication (local only)

- Login with username and password stored in the app's settings.
- Register tab: username, password, confirm password. Minimum 4 characters. On success the app signs the new user in automatically.
- Superuser bypass: a hidden control accepts a bypass password to enter without an account.
- Logout is in the sidebar footer.

**Drop in the MIS:** all of it. The MIS uses its own staff login and roles.

## 0.3 Navigation and shell

- Left sidebar: school mark, class switcher (JHS / SHS), **Grading Hub** link, active-class card (subject, section, level, quarter), dark/light toggle, logout, version and credits.
- Sidebar collapses to an icon rail on desktop, becomes a drawer under `md`.
- Header on mobile shows a menu button, the app name, and the current view.
- Both workspaces are full-screen routes; the adviser portal hides the sidebar and uses its own tab rail.

## 0.4 Shared data concepts

| Concept | Meaning in the app |
|---|---|
| **Project** | One teacher's gradebook: one subject, one section, one school year, many quarters. Self-contained, like a document. |
| **Adviser class** | One advisory section: many students, many imported subjects, one matrix. Key is `SY|GradeLevel|Section`. |
| **Workspace** | `JHS` or `SHS`. Decides period names, default subjects, subject duration rules and composite groups. |
| **Quarter key** | `1st Quarter` … `4th Quarter` (Quarter calendar) or `1st Trimester` … (Trimester). SHS semesters map Q1–Q2 and Q3–Q4. |
| **Student** | Teacher side: `id`, `lrn` (12 digits), `name`, `sex`, optional `studentNumber`, `status` = Active / Dropped / Transferred. Adviser side: `lrn`, `name`, `sex`, `age`, `birthdate`, `trackStrand`. |
| **Subject identity** | Both sides key a subject by an immutable `subjectUID` (e.g. `SUB-2026-000145`). A rename must not split a subject into two columns. |
| **LRN** | The only join key between the two workspaces and the only key exam tools use. |

## 0.5 Global settings

One settings screen, shared by both workspaces:

| Group | Fields |
|---|---|
| School and teacher defaults | School name, default teacher name, principal / head teacher, DepEd school ID (6 digits), division, region, district (optional) |
| Grading defaults | Default passing grade (50–100), default transmutation policy (2015 or 2027), academic calendar mode (Quarter = 4 terms, Trimester = 3 terms; JHS only) |
| Appearance | System theme (light/dark), system language (English/Filipino) |
| Logos | Default school logo, default DepEd logo (upload PNG/JPEG; compressed before saving) |
| DepEd weights matrix | Per subject: WOW %, PPT %, QSTE %. Each row must total 100% or the row is marked FAIL and saving is blocked |
| Credentials | Username and password (local) |
| Backup and restore | Download a versioned archive, restore an archive, storage monitor, free-up-storage cleanup, database reset |
| Academic year rollover | Start a new school year; keeps the previous year's archive |
| Developer console | Lock/unlock the dev console, error log |

Default subject weights shipped with the app:

| Subject group | WOW (written works) | PPT (performance tasks) | QSTE (quarterly exam) |
|---|---|---|---|
| English, Filipino, Mathematics, Science, AP, Values Education | 20% | 50% | 30% |
| Music & Arts, PE & Health, TLE / EPP | 20% | 60% | 20% |

Subject-name matching is forgiving: "Math", "Algebra", "Geometry", "Statistics" fall back to Mathematics; "Araling Panlipunan", "History" fall back to AP; "GMRC", "ESP", "Edukasyon" fall back to Values Education; MAPEH / Music / Art fall back to Music & Arts; PE / Health fall back to PE & Health; TLE / EPP / TVL / ICT fall back to TLE.

## 0.6 Safety features (shared)

| Feature | Behaviour to replicate |
|---|---|
| **Auto-save** | Every change is written immediately. A small indicator confirms the last save. |
| **Backup reminder** | A modal every 30 minutes offers "Backup Now" (timestamped JSON) or "Skip for Now". Resets the timer after a backup. |
| **Backup archive** | JSON with `metadata` (`archiveVersion`, `appVersion`, `schoolYear`, `calendarType`, `createdAt`, `createdBy`, counts) plus `projects`, `adviserClasses`, `globalSettings`. |
| **Restore validation** | Rejects invalid JSON, a missing `metadata` block, a missing required metadata field, an unsupported `archiveVersion`, and a missing `projects` array — each with a message that names the exact problem. |
| **Data Health dialog** | Live audit, filterable by All / Critical / Warnings / Notices, with Re-scan. A blocking variant appears at startup when saved data could not be read. |
| **Yearly reset** | Three steps: Review → Archive Backup (must download) → type `INITIATE` → reset for the next school year → reload. Reappears each start until done. |
| **Downloaded-file locator** | After any JSON export, a panel tells the user where the file went. |

## 0.7 Data health checks (exact rules)

Teacher projects:
- Blank student name → warning.
- Duplicate LRN inside a section → critical.
- LRN not 12 digits → notice.
- Perfect score missing, zero or not a number → critical.
- Score that is NaN or infinite → critical.
- Negative score → critical.
- Score greater than the perfect score → critical.

Adviser classes:
- Blank student name → warning.
- Duplicate LRN in the class → critical.
- Imported grade that is NaN → critical.
- Imported grade outside 50–100 → warning.
- Imported grade for an LRN not in the masterlist → notice. The message names the learner from the imported file, from another advisory class, or from a teacher roster, and says where that LRN was found.
- Days absent greater than the month's school days → warning.

Unreadable saved data found at startup becomes a critical storage issue with a "restore a backup" recommendation.

## 0.8 DepEd computation engine

**Written works / performance tasks / exam percentages.**
For each category: `sum of scores ÷ sum of perfect scores × 100`. Missing scores are skipped, never counted as zero.

**Initial grade.** `WW% × WW weight + PT% × PT weight + QE% × QE weight`.

**Final grade.**
- Policy `2015`: the initial grade, rounded to the nearest whole number (0-based, no transmutation).
- Policy `2027`: the MATATAG adjusted transmutation table.

**Policy selection.** Default policy comes from the school year: start year 2027 or later → `2027`, otherwise `2015`. The teacher can change it per project.

**MATATAG (2027) transmutation, upper band** (initial → card grade): ≥99.50→100, 98.32→99, 97.14→98, 95.96→97, 94.78→96, 93.60→95, 92.42→94, 91.24→93, 90.06→92, 88.88→91, 87.70→90, 86.52→89, 85.34→88, 84.16→87, 82.98→86, 81.80→85, 80.62→84, 79.44→83, 78.26→82, 77.08→81, 75.90→80, 74.72→79, 73.54→78, 72.36→77, 71.18→76, 70.00→75. Below 70.00: 65.34→74, 60.67→73, 56.01→72, 51.34→71, 46.67→70, 42.01→69, 37.34→68, 32.68→67, 28.01→66, 23.35→65, 18.68→64, 14.01→63, 9.35→62, 4.68→61, else 60.

**DO 8, s. 2015 transmutation table** (used when a school wants the old card): 100→100, 98.4→99, 96.8→98, 95.2→97, 93.6→96, 92.0→95, 90.4→94, 88.8→93, 87.2→92, 85.6→91, 84.0→90, 82.4→89, 80.8→88, 79.2→87, 77.6→86, 76.0→85, 74.4→84, 72.8→83, 71.2→82, 69.6→81, 68.0→80, 66.4→79, 64.8→78, 63.2→77, 61.6→76, 60.0→75, 56.0→74, 52.0→73, 48.0→72, 44.0→71, 40.0→70, 36.0→69, 32.0→68, 28.0→67, 24.0→66, 20.0→65, 16.0→64, 12.0→63, 8.0→62, 4.68→61, else 60.

**Remarks.** `finalGrade >= passingGrade` → "Passed". Otherwise "Needs Intervention".

**Subject final rating (adviser side).** No silent averaging of partial data:
- JHS / trimester: every period in the calendar must have a grade, else the subject has no final.
- SHS: a semester counts only when both of its quarters have grades. A half-filled semester makes the subject incomplete. One complete semester gives that semester's average; two complete semesters give the four-quarter average.

**Composite subjects** (language group, MAPEH group): the composite grade is the average of the component grades, reported as a **whole number** (components too). The subject can only be final when all components are graded for the needed quarters.

## 0.9 Calendar

- Default: 4 quarters (1st–4th).
- Trimester mode: 3 periods.
- First period is the default active quarter for new projects.

## 0.10 Persistence model

- Primary store: `localStorage`, keys `srphs_projects_p2` (teacher projects), `srphs_adviser_classes` (adviser classes), `srphs_settings_p2` (settings), plus auth and cache keys.
- Mirror: the Tauri app-data folder (`edu.srphsi.gradeapp`), written on every change, so a reinstall does not destroy data.
- Startup order: localStorage → app-data copy → empty seeded workspace (only when both are absent).
- Unreadable data is recorded and surfaced in Data Health; it is never silently overwritten.

---

# PART A — TEACHER GRADING SIDE (SUBJECT TEACHER)

The teacher owns **one subject in one section**. The teacher's output is a class record and a machine-readable grade export for the adviser.

## A.1 Project Hub ("Grading Hub")

**What it does.** Lists the teacher's gradebook projects for the active workspace (JHS or SHS), creates new ones, and shows class analytics.

**Features.**
1. Workspace filter: the hub shows only the active curriculum's projects.
2. New project form: subject, section, grade level, school year, starting quarter, passing grade, transmutation policy.
   - SHS adds: assessment profile (see A.2), project duration (Whole Year / One Semester), semester (Semester 1 / Semester 2). The quarter picker is limited to valid quarters for that duration and semester.
   - Custom weights option: three percentages that must total 100.
3. Project cards: subject, section, level, school year, quarter, learner count, click to open the class workspace.
4. Row actions: Open Workspace, Duplicate Project, Delete Project (typed confirmation).
5. Archive action for finished projects.
6. **Class analytics** for a selected project:
   - Cards: learners, average grade, passing rate (with failing rate), highest/lowest, completion (grade-cell coverage), missing marks.
   - A frequency distribution of card grades using DepEd descriptors.
   - A consolidation tab that combines the section's subjects into one class view.
   - Print-friendly view and a consolidated PDF export.
7. School-and-grading defaults summary with a link to Settings.

## A.2 Class workspace shell

Header:
- School name, project title (`Subject • Class Grid (Section)`).
- Teacher chip — opens the project editor (teacher, subject, section, school details).
- Completion toggle: "Quarter In Progress" / "Quarter Completed". A completed quarter shows a banner and a "Reopen for Editing" button.
- Quarter switcher (one button per period of this project).
- Tabs: **Gradebook**, **Assessments (n)**, **Roster (active count)**, **Reports & Print**.
- "Grading Hub" back button.

Class context panel:
- SHS: Assessment profile picker with three optgroups — DepEd Order 8 s. 2015 (old curriculum), MATATAG profiles, Custom.
- Grading policy picker: 0-Based (2015) or MATATAG Adjusted Transmutation (2027).
- Read-only line: weights (e.g. "Written/Oral Works (20%) / Performance/Product tasks (50%) / Quarterly/Term Exams (30%)") and passing grade.
- Undo / Redo score edits, with a count of available steps.

**SHS assessment profiles (shipped presets).**

| Group | Profile | WOW | PPT | QSTE |
|---|---|---|---|---|
| Old curriculum (DO 8) | Core subjects | 25% | 50% | 25% |
| Old curriculum | Academic track, all subjects | 25% | 45% | 30% |
| Old curriculum | Academic track, immersion/research | 20% | 70% | 10% |
| Old curriculum | TVL / Sports / Arts & Design, all subjects | 20% | 60% | 20% |
| Old curriculum | TVL / Sports / Arts & Design, immersion | 10% | 80% | 10% |
| MATATAG | Profile 1 — core subjects and academic electives | 20% | 50% | 30% |
| MATATAG | Profile 2 — field exposure, arts apprenticeship, creative production, innovation | 15% | 70% | 15% |
| MATATAG | Profile 3 — arts, sports, health and wellness electives | 20% | 60% | 20% |
| MATATAG | Profile 4 — research electives, design and innovation | 40% | 60% | 0% |
| MATATAG | Profile 5 — TechPro electives | 15% | 65% | 20% |
| MATATAG | Profile 6 — work immersion | 20% | 80% | 0% |
| — | Custom | teacher's own three percentages | | |

Import / export toolbar in the class panel:

| Direction | Button | Does |
|---|---|---|
| Import | Import Excel record | Reads a class record spreadsheet (scores and roster). |
| Import | Import TSEK scores | Reads a scanned-exam result file (A.9). |
| Import | Restore backup | Restores this gradebook from a JSON snapshot. |
| Export | Export for adviser | Opens the JSON / Excel export dialog (A.10). |
| Export | Export class record | Downloads the class record as CSV. |

## A.3 Gradebook grid

The main score-entry surface.

Layout:
- Frozen student column (name, LRN, sex chip, status chip) on the left.
- One column group per category: **Written Works**, **Performance Tasks**, **Quarterly Exam**. Each group has its assessment columns, plus `Total`, `P.S.` (perfect-score sum) and `W.S.` (weighted score).
- Right side: `Initial`, `Final`, `Remarks`.
- Group headers include quick "+ Add WW / + Add PT / + Add QE" buttons.
- Clicking an assessment column header opens that assessment's editor.

Score entry:
- Click a cell to edit; the cell becomes a number input limited to 0…perfect score.
- Keyboard: arrows move between cells, Enter commits and moves down, Tab / Shift+Tab move sideways, Escape cancels. The table keeps a visible focus row and focus column.
- Invalid or blank cells are highlighted.
- Abbreviations: WW = written works, PT = performance tasks, QE = quarterly exam; on the adviser side WOW / PPT / QSTE.

Behaviour rules:
- Only **Active** learners appear in the grid; Dropped and Transferred learners are excluded but kept in the roster.
- A learner with an adjustment, a reassessment or a pending state is badged on the row.
- Empty-project and empty-roster states offer the next action (open roster, add an assessment).
- Learner filter box: "Name or LRN…", with a "Showing x of y" counter.

Undo / redo covers score edits per session, with a tooltip count.

## A.4 Assessment builder

**Assessment fields:** name, category (Written Works / Performance Tasks / Quarterly Exam), perfect score (1–1000), date (optional), description (optional), sort order.

Assessment list:
- Shows category chip, name, date, description, perfect score.
- Reorder (move up / move down).
- Edit (same form), delete (typed confirmation; deleting purges all score cells under it).
- Per-assessment reassessment toggle ("Reassess: On / Off") when reassessment is enabled globally.
- Per-assessment class mastery panel: mastery %, mastered count, eligible count, and a "Reteaching Recommended" warning when the share below mastery meets the intervention threshold.

Creation panel sits beside the list, so a teacher can add several assessments without leaving the tab.

## A.5 Learner roster

**List:** search by name or LRN, sort by name A–Z / Z–A / LRN / sex, filter by status with counts (Active, Transferred, Dropped). Each row shows name, LRN, sex, student number, status chip, and actions.

**Actions per learner:**
- Edit: LRN (digits only, max 12), name (uppercased), sex, status.
- Mark Active (reactivate; previous scores are kept).
- Delete (typed confirmation; removes the learner and their scores).

**Add learner form:** LRN (12 digits), name (`LASTNAME, FIRSTNAME MIDDLE_I.`), sex, optional student number.

**Bulk paste import:** paste lines separated by tabs, commas or runs of two spaces. The parser auto-detects a 12-digit LRN, a sex token (`M`, `Male`, `F`, `Female`), and treats the rest as the name. Rows with no LRN get a placeholder (`TEMP00000001`) and are flagged. Duplicates against the existing roster are blocked. A preview shows valid rows and duplicate count before import.

## A.6 Mastery-based reassessment

Purpose: let a learner who did not master a component take it again, under a stated policy.

**Settings:** enabled, mastery threshold (% of perfect score, default 75), intervention threshold (% of the class below mastery that triggers reteach advice, default 50), policy (`Average`, `Highest`, `Replacement`).

**Use:**
- A "Reassessment mode" button in the class panel turns the mode on/off. Turning it on enables the settings and all assessments in one save.
- In the mode, each cell shows the original score and the effective score; eligible cells are highlighted amber, mastered cells green, reassessed cells neutral.
- Clicking an eligible cell enters the reassessment score.
- The banner states the active policy and mastery threshold.

**Effective-score rule.** If the original score reaches the mastery threshold, keep it. Otherwise: `Highest` = better of the two; `Replacement` = the reassessment score; `Average` = mean of both, rounded to 2 decimals. Reassessment applies only to assessments with reassessment enabled.

**Per-learner state:** Normal, Mastered, Eligible, Reassessed.

## A.7 Grade adjustment (teacher override)

Purpose: apply a documented adjustment to a learner's final card grade, keeping the raw computation.

- Toggle "Grade adjustment on/off" in the class panel.
- On a learner row, enter a new final grade and a reason. The app records: original grade, adjusted grade, difference, how the difference splits across WW / PT / QE by weight, reason, teacher, subject, timestamp.
- The row shows "Adj: 82 → 85". The adjustment log button opens the log of every adjustment in the quarter; the log can be reviewed from the mode.
- The adjusted grade replaces the computed grade only while adjustment mode is on for that quarter.
- Adjustment mode is teacher-only. (The adviser has a separate override action — B.5.)

## A.8 Excel import (class record)

Reads a spreadsheet produced by the teacher Excel export (or the same layout) to fill roster and scores. Any import must report what it read and what it rejected; nothing is silently dropped.

## A.9 TSEK score import

Purpose: bring scanned exam results (from the TSEK exam-checker app) into the gradebook as one assessment.

**Accepted file:** TSEK "GradeApp scores" export (`SRPHS_EXAM_SCORES`, version 1.0): subject, section, grade level, school year, teacher, quarter, category (`WW` / `PT` / `QE`), assessment name, exam code, total points, learner list, result rows.

**Rules to replicate exactly:**
1. **LRN decides ownership.** Any learner in the file who is not in the gradebook **blocks the whole import** — no partial import.
2. Grade level and section **must** match. Subject and school year only **warn**.
3. Only **raw points** are imported. TSEK's transmuted grade is ignored.
4. Learners with no result, an incomplete manual score set, or a review flag are left **blank**, never scored zero.
5. Category maps `WW→WOW`, `PT→PPT`, `QE→QSTE`.
6. Duplicate columns and inconsistent perfect scores are refused.
7. An imported assessment records its external source (`app: tsek`, exam code, export timestamp, import time).

**Import dialog** shows a field-by-field check (grade level, section, subject, school year), a row-by-row preview with statuses (`score`, `missing-result`, `needs-review`, `incomplete`, `invalid`, `unmatched`), and the chosen target category and perfect score.

## A.10 Export for the adviser

Dialog "Export grades for adviser":
- Format: **JSON (Adviser Portal)** or **Excel (.xlsx)**.
- Quarter checkboxes plus "Select all (consolidated)".
- The JSON note says the file also carries a full gradebook snapshot for restore.
- Download button is disabled until at least one quarter is selected.
- Filename: `Subject_GradeLevel_Section_Quarters.json` (or `Consolidated`).

**What the JSON contains** (Part C.1 has the full contract): export type, version, timestamp, subject UID and name, school year, grade level, section, teacher, workspace, one block per selected quarter with `{lrn, studentName, grade, status}`, and the full gradebook snapshot.

**Rules:** only Active learners are exported (Dropped/Transferred would create orphan grades). A learner is included for a quarter when they have any raw score in it, or a saved adjustment.

## A.11 Class record export and print

- **Export class record (CSV)** — the full grid: names, LRNs, sex, every assessment score, totals, percentages, weighted components, initial, final, remarks.
- **Reports & Print → Download PDF** — vector class record, all pages, with school and DepEd logos, summary block, and signature lines.
- **Reports & Print → Print** — direct print on Windows; on macOS and Android it routes to the PDF path because direct printing is unreliable there.

## A.12 Reports & Print tab

1. **Learner individual progress card** — choose a learner from a dropdown of active learners. The printed section shows:
   - Learner profile (name, LRN, sex, status).
   - Component ratios: WW% score → weighted%, PT% → weighted%, QE% → weighted%, weighted initial score, final card grade with remarks.
   - Assessment-by-assessment breakdown in three columns (written works, performance tasks, quarterly exams), with score / perfect score and percentage.
2. **Assessment difficulty & passing ratios** table for the quarter: category, assessment, perfect score, scored count, class mean, mean %, passed (≥75% of perfect score), pass ratio, difficulty label.
   - Difficulty: Easy ≥ 85% mean, Moderate 70–84%, Challenging below 70%.
3. **Class grade summary table** — number, student name, LRN, sex, WW weighted, PT weighted, QE weighted, initial, final card, remarks.
4. **Signature block** — "Prepared & Computed By" (teacher) and "Verified & Approved By" (principal from settings), with role captions.
5. Export buttons: Download PDF (all pages), Print, Export Excel, Export CSV.

## A.13 Gradebook restore

Restore this gradebook from a JSON snapshot (the `gradebookSnapshot` inside an export, or a dedicated snapshot file). The restore validates the file first and names any problem. On success the project is replaced with the snapshot and the user is told what was restored.

## A.14 Roster export (for TSEK and printing)

Dialog "Export roster": plain text list of LRN, complete name and sex; TSEK roster file (`.json`, `SRPHS_CLASS_ROSTER` v1.0); editable Word table (`.docx`).
- Active learners only by default; inactive learners are opt-in and keep their status.
- The JSON export is **blocked** when an included learner has a missing, malformed or duplicated LRN, with the exact learners listed.

## A.15 Teacher-side invariants (do not lose these in the MIS)

1. A project is one subject × one section × one school year, with its own quarters, assessments and roster.
2. Raw scores live only with the teacher. The adviser receives **final quarterly grades**, never raw scores.
3. A learner's subject is identified by `subjectUID`; renaming a project must not create a second subject downstream.
4. Dropped and Transferred learners keep their data but leave the grid and the export.
5. Missing scores reduce the denominator; they are never zero.
6. The completion flag is advisory: the class can always be reopened.
7. Undo/redo and the adjustment log make every manual change reversible or at least visible.

---

# PART B — ADVISER WORKSTATION

The adviser owns **one section across all subjects**. The adviser combines teacher exports, fixes gaps, decides quarter scope, ranks, awards, and prints official forms.

## B.1 Entry and section selector

- Header: "Adviser Portal", school name, **Data Health** button, **Main Hub** button.
- Section selector: dropdown of advisory classes, labelled `GradeLevel - Section (SY)`. "New section" button.
- Selected-section actions: delete section (typed confirmation, explains that advisees, imported grades, overrides and attendance are erased but teachers' gradebooks are not), and a live line "N students · M grade files".
- **Pending-finalize banner:** lists quarters that hold grades but are not finalized, with "Finalize <quarter>". This is a **reminder, not a lock** — every tab keeps working.
- Empty state: "Adviser grade consolidation" explanation plus "Create advisory section".

**Create section form:** school year, grade level, section name, workspace (JHS/SHS), and for SHS a track/strand (track only for the new curriculum, track and strand for the old one). Duplicate `SY|GradeLevel|Section` is refused.

**Left rail (desktop) groups the tabs:**

| Group | Tabs |
|---|---|
| Class records | Masterlist, Import Grades, Direct Grade Entry, Grade Matrix |
| Results | Rankings, Awardees, Performance |
| Reports & settings | SF-9 / Report Card, Override Log, Settings |

On small screens the rail becomes a "View" dropdown.

## B.2 Masterlist

The canonical advisee list. Every grade import is matched to it by LRN.

- Table of students: LRN, name, sex, age (computed from birthdate), birthdate, track/strand, with edit and delete actions and a per-student grade view.
- **Add student:** LRN, name, sex, age, birthdate, and a required **reason** (Late enrollee, Teacher omitted learner, Approved correction, Other).
- **Bulk paste:** same parser as the teacher roster (tab/comma/2-space separated, auto-detected LRN and sex, placeholder LRNs flagged, duplicates blocked), with preview.
- **Delete student:** inline confirmation dialog with a required reason (never a browser `confirm`).
- Every add, edit and delete writes to the override log.

## B.3 Import Grades (combine teacher exports)

The adviser's main intake.

**Two import modes:**
1. **Other subject** — one file: JSON from the teacher gradebook, or Excel class record. Choose the quarter, and (SHS) whether the subject runs the whole year or one semester.
2. **Language / MAPEH group** — two component files (e.g. English and Filipino; Music & Arts and PE & Health) plus the group name. The app stores the component grades and computes the composite.

**Checks before saving:**
- The file must be a valid subject-grade file (`SRPHS_SUBJECT_GRADES`); a missing subject UID or roster row is refused with a specific message.
- Quarter must be open (not finalized, no earlier blocking quarter).
- Grades are matched to the masterlist by LRN.

**Replace behaviour:** if the subject already has grades for that quarter, the app opens a **comparison dialog**: unchanged count, changed learners (before → after), learners only in the existing file, learners only in the new file, and "identical". Nothing is replaced until the adviser confirms.

**After import:**
- The subject appears in the matrix with its quarter column(s).
- A **subject summary modal** shows what was imported: subject, UID, quarter, learner count, group components, locks.
- Imported records can be **locked / unlocked**, **deleted**, and **renamed** (see B.6).
- For SHS, an import carries or asks for the subject's duration.

**Quarter finalize / reopen** controls sit in this tab too (B.4).

## B.4 Quarter finalization (SHS focus)

Purpose: fix each subject's **timeframe** once per quarter so that later quarters and the report card are unambiguous.

**Why it exists.** A subject either runs the whole year (one name across every quarter) or only inside its semester (Q1–Q2 or Q3–Q4). Without this decision, the same subject can appear twice in the matrix and in SF-9.

**Finalize dialog:**
- Opens with timeframes **inferred from the grades on file** and a ready-to-confirm summary: "N whole-year, M semestral".
- A per-subject dropdown is available behind "Adjust timeframes". Duration choices: Whole Year, One Semester.
- Adding a **direct-entry subject** is an optional extra form inside the dialog.
- Detects a subject graded in **both semesters** and forces Whole Year.
- Refuses to finalize a quarter while an **earlier quarter with records** is unfinalized, and offers to jump to that quarter.
- On confirm: renames later uploads to the defining quarter's name, stores the duration on every record of the subject, removes empty placeholder records outside the subject's scope, locks every record of the quarter, and writes "Quarter Finalized" to the log.

**Reopen:** unlocks every record in the quarter, clears the finalized flag, and records "Quarter Reopened" plus the quarter as the one being edited (so the finalize reminder does not immediately nag).

**Rules to replicate:**
1. Finalization is ordered: earlier quarters with real grades must be finalized first.
2. A quarter "needs finalizing" only when it holds real grades; empty placeholders never block.
3. Final SF-9 download is gated on all quarters being finalized; preview is not.
4. JHS is always whole-year and does not expose the finalize flow. The helpers still default safely.
5. Once quarters are finalized, an SHS quarter column list shows only the subjects that belong to it.

## B.5 Direct Grade Entry

For part-time teachers who have no gradebook and hand grades over on paper.

- Create a direct-entry subject: subject title, teacher name (optional, defaults to "Part-time Teacher"), first quarter.
- Records are created for the subject's whole scope: SHS both quarters of the chosen semester, JHS all four quarters, all sharing one `DIR-…` UID so rename, delete, locks and finalization treat it as one subject.
- Validation: empty title, duplicate title (with a helpful message when the same title already exists in the sibling quarter), finalized quarter, and a blocking earlier quarter are all refused with a plain-language reason.
- Entry grid: every masterlist learner with a grade box (0–100). Save writes the grades, sets a reason (default "Part-time teacher direct grade submission"), and logs "Direct Grade Saved" / "Direct Grade Edited".
- The tab shows the subject's quarters as tabs, with lock/reopen controls and the finalize dialog available.

## B.6 Grade Matrix

The consolidated view: students × subjects × quarters.

- Period tabs: **Final Grades** and each quarter. It opens on the latest quarter that has data when finals are incomplete; otherwise on Final.
- Columns: number, learner, sex, then one column per subject (composites expand into their component columns plus the composite column), then general average, rank, honors, promotion.
- Cells show the quarter grade, blank when missing. SHS quarters hide subjects that do not belong to them once finalized.
- **Override a grade:** click a cell → enter the corrected grade and a required reason → the change is recorded in the override log with before/after.
- **Rename subject:** opens a rename dialog; validates empty/duplicate names; renames the subject identity (all its quarter records, or the direct-entry identity), keeps the subject-order column consistent, updates language-group labels and component names, and logs "Subject Renamed".
- **Delete subject:** blocked while any of its records is locked (with an instruction to unlock in Import Grades); otherwise confirm and remove the records, keep the audit entry, and remove the column only when nothing else uses the name.
- **Per-student grade modal:** a detail view of one learner's subjects and quarters, plus attendance summary.
- **Export grade matrix JSON** — the SF-10 payload (B.11).

## B.7 Rankings

- Period selector: **Final Grades** plus each quarter.
- Summary cards: class average, highest general average, lowest general average, honors candidates (finals only).
- Search by LRN or name; sex filter (All / Male / Female).
- Leaderboard: rank, learner name, sex, average, honors classification, promotion status.
- Top three get medals/colors; ties share the same rank.
- **Rule:** a provisional average (some subjects still pending) is never ranked; honors are awarded only on the completed final rating. Per-quarter rankings use only the subjects graded in that quarter.

## B.8 Awardees and certificates

- Period selector (Final or a quarter) and a certificate date field (defaults to "12th of December 2026 at <school>").
- Groups awardees by honors level: With Highest Honors, With High Honors, With Honors.
- A quarter award requires the learner's own subjects to be **complete for that quarter**; the quarter average and the minimum-grade rule are applied to the subjects graded in that quarter.
- Coverage note: how many subjects are graded in the period and how many learners are incomplete.
- **Certificate PDF:** "Certificate of Academic Excellence", A4 portrait, **two certificates per page** (top and bottom halves, dotted separator), gold double border with corner accents, DepEd and school logos, "Republic of the Philippines / Department of Education", school name, learner name (auto-scaled to one line, underlined), citation line with the average, honors label, period and school year, "Given and signed this <date>", and two signature lines (class adviser, school principal).
- **Preview modal** before generating, and a list PDF of awardees.

## B.9 Performance dashboard (class analytics)

- Period selector (Final or quarter).
- Stat cards: total passes, total fails, promoted learners, retained learners.
- Per-subject table: subject average, pass rate, fail rate (a composite counts only when all components are graded for the period).
- A chart view of subject performance.

## B.10 SF-9 report cards

DepEd Learner's Progress Report Card.

- Learner list with checkboxes, select-all, and (SHS) a **track/strand filter** built from the strands actually assigned, plus unassigned configured strands, each with counts.
- Row badges: Retained, Missing Grades, "N subjects pending".
- **Rate Values & Attendance** button per learner opens the rating modal:
  - Observed values per quarter — Responsible, Obedient, Compassionate, Kind, Service-Oriented — rated AO / SO / RO / NO (or blank).
  - Attendance per month: school days (from the class config) and days absent, with computed days present.
- **Preview** opens an HTML report card (works on desktop and tablet). **Download** produces the PDF.
- Download is **blocked** while any quarter is unfinalized, with a message naming the quarters.
- Configuration checklist shown to the adviser: all quarter grades imported, values and attendance rated, adviser/principal names and logos set in Settings.

## B.11 SF-10 matrix export

Exports the advisory grade matrix as the registrar's permanent-record payload:
- `exportType: DEPED_SF10_GRADE_MATRIX`, version 1.0.
- School info (name, school ID, district, division, region) and class info (school year, grade level, section, workspace, track/strand, adviser, principal, passing grade).
- Subjects summary with composite components.
- One record per learner: LRN, full name, **parsed name parts** (last, first, middle, extension), sex, age, birthdate, track/strand, per-subject quarters + final rating + action taken (`Passed` / `Failed` / `Incomplete`) + composite components, general average, action taken (`Promoted` / `Retained` / `Conditional` / `Pending`), honors, rank, and attendance summary.
- Filename: `SF10_GradeMatrix_<Grade>_<Section>_<SY>.json`.
- Only subjects the learner actually has grades in are included.

## B.12 Override log

Audit trail table for the whole advisory class: date/time, adviser, student or subject, action, changes (old → new, old struck through), reason.

Logged actions: Student Added, Student Edited, Student Deleted, Manual Grade Entry, Grade Edited, Subject Imported, Subject Replaced, Subject Locked, Subject Unlocked, Direct Grade Entry Created, Direct Grade Saved, Direct Grade Edited, Subject Renamed, Subject Deleted, Quarter Finalized, Quarter Reopened.

Rows are newest first and cannot be edited in the UI.

## B.13 Adviser settings

Per section (separate from global settings):
- Adviser name, principal name, promotion passing grade.
- SHS: default track/strand for the section, plus an editable list of available tracks/strands (add, remove, reset to defaults).
- DepEd institutional details: school ID, division, region, district.
- Honors criteria: three tiers, each with a minimum average and a minimum grade in any subject. Defaults: Highest Honors 98 average / 90 in every subject; High Honors 95 / 85; Honors 90 / 80.
- Attendance structure: ordered month list (default June, July, August, September, October, November, January, February, March, April) and school days per month (defaults 15, 23, 22, 21, 23, 20, 22, 20, 21, 10).
- Language / composite groups: label plus component subjects (SHS default "Languages" = English + Filipino; JHS default "MAPEH" = Music & Arts + PE & Health).
- Subject order: reorder the matrix columns up/down; merged automatically with imported subject names.
- Logos: DepEd logo and school logo for prints (compressed on upload).
- Delete section (typed confirmation).

## B.14 Adviser rules and invariants

1. Grades enter the adviser only as **final quarterly grades** per subject, with a subject UID.
2. Masterlist LRNs are the join key; a grade for an unlisted LRN is a data-health notice, not a silent drop.
3. A subject is one identity across quarters. Rename and delete act on the identity, not one column.
4. Finals, honors and promotion wait for complete data. No provisional number is ever presented as final.
5. SHS averages only the subjects the learner actually takes. JHS averages every subject.
6. Honors and certificates use the honored minimum-grade rule as well as the average.
7. Every manual change is logged with a reason.
8. Finalization is ordered and reversible with a reason.

## B.15 Adviser data model (fields to model in the MIS)

`AdviserClass`: id (`SY|Grade|Section`), schoolYear, gradeLevel, section, workspace, adviserName, principalName, trackStrand, availableTracksStrands, schoolId, division, region, district, students[], subjectOrder[], languageGroups[], honorsCriteria, promotionPassingGrade, manualPromotionStatus{LRN→Promoted|Retained}, observedValues[], attendance[], attendanceConfig, importedGrades[], overrideLog[], finalizedQuarters{quarter→timestamp}, editingQuarter, logos.

`ImportedSubjectGrades`: subjectUID, subjectName, quarterKey, isLanguageGroup, isMAPEHGroup, grades{LRN→number}, studentNames{LRN→name}, languageRawGrades{component→{LRN→grade}}, isLocked, lockedAt, importedAt, isDirectEntry, directEntryTeacher, subjectDuration (Whole Year | One Semester).

---

# PART C — FILE CONTRACTS

## C.1 Subject grade export (teacher → adviser)

```json
{
  "version": "1.0",
  "exportType": "SRPHS_SUBJECT_GRADES",
  "exportTimestamp": "ISO-8601",
  "subjectUID": "SUB-2026-000145",
  "subjectName": "Mathematics",
  "schoolYear": "2026-2027",
  "gradeLevel": "Grade 10",
  "section": "Rizal",
  "teacherName": "…",
  "workspace": "JHS",
  "quarters": [
    { "quarterKey": "1st Quarter",
      "grades": [ { "lrn": "109827364512", "studentName": "…", "grade": 88, "status": "Active" } ] }
  ],
  "gradebookSnapshot": { "schemaVersion": 1, "exportedAt": "…", "project": { } }
}
```

Notes: only Active learners; a quarter block exists only for selected quarters; the snapshot always covers every quarter so the file can restore the gradebook.

## C.2 TSEK exam scores (TSEK → teacher gradebook)

`exportType: "SRPHS_EXAM_SCORES"`, version 1.0. Carries subject UID and name, school year, grade level, section, teacher, workspace, quarter, category (`WW`/`PT`/`QE`), category label, assessment name, exam code, total points, `learners[]` (lrn, name, status) and `results[]` (lrn, points earned/possible, written points, manual scored/manual count, manual complete flag, review flag).

## C.3 Class roster (teacher → TSEK)

`exportType: "SRPHS_CLASS_ROSTER"`, version 1.0. School name, school year, grade level, section, teacher, workspace, generated timestamp, `learners[]` (LRN, name, sex, status, student number), excluded-inactive count. Blocked on LRN problems.

## C.4 SF-10 grade matrix (adviser → registrar tool)

`exportType: "DEPED_SF10_GRADE_MATRIX"`, version 1.0, as described in B.11. The registrar tool accumulates years by LRN into a cumulative permanent record and prints SF-10 JHS / SHS per DepEd Order 58, s. 2017. That external tool is out of scope for the MIS frontend.

## C.5 Backup archive

`metadata` (`archiveVersion` "1.0", `appVersion`, `schoolYear`, `calendarType`, `createdAt`, `createdBy`, counts) + `projects[]` + `adviserClasses[]` + `globalSettings`.

---

# PART D — REPLICATION MAP FOR THE MIS

These are suggested placements. The MIS repo's own rules and the existing schema decide the final shape. Every write must go through a Laravel endpoint; the client shows server-computed values.

## D.1 Teacher grading side

| GradeApp feature | MIS placement | Notes |
|---|---|---|
| Project Hub, project per subject × section | Existing **Class record** (`/my-classes/classes/:id/record`) | The MIS class already ties subject + section + teacher. Keep one record per class per term. |
| Gradebook grid, assessments, scores | Existing class record WW/PT/QA grid | Already built (mis-25). Keep the keyboard model, frozen name column, per-category totals. |
| Undo / redo of score edits | Add client-side undo stack on the record page | No server change needed. |
| Reassessment (mastery) mode | Extend the class record: per-activity reassessment score, mastery threshold, policy, intervention threshold | Server must store both original and reassessment scores; the effective score is computed server-side. |
| Grade adjustment + log | Extend with an adjustment row per learner per quarter (original, adjusted, split, reason, actor) | Audit-logged, not a silent edit. |
| Excel class-record import | Server import endpoint (validated, reports rejects) | Do not parse and save in the browser only. |
| TSEK score import | Server import endpoint with the exact rules in A.9 | LRN mismatch blocks; raw points only; blanks stay blank. |
| Export for adviser | **Drop.** The adviser reads the same database in the MIS. Keep the JSON contract only for the one-time archive migration. | This is the biggest change: no file handoff in the online system. |
| Class record PDF / print / CSV | Already exists (printable class record) | Keep server-prepared exports if a true XLSX/CSV is needed. |
| Completion flag | Existing submit/lock of a quarter | The MIS uses submit + lock with a reason; keep the advisory tone. |
| Roster export, TSEK roster JSON | Keep as a server-prepared download if TSEK still ingests it | Otherwise drop. |

## D.2 Adviser workstation

| GradeApp feature | MIS placement | Notes |
|---|---|---|
| Adviser section selector | Existing **My classes → advisory section block** | One advisory section per teacher per school year. |
| Masterlist | Advisory roster (from enrollment, not typed) | In the MIS the roster comes from enrollment. Keep add-late-enrollee and edit, but write through enrollment endpoints. |
| Import Grades (file intake) | **Drop the file step.** Use imported subject grades already in the database via class records. Keep the language/MAPEH composite logic server-side. | If a part-time teacher has no MIS account, use direct entry (below). |
| Replace-file comparison | **Drop.** | Replaced by the server's normal update + audit. |
| Quarter finalization (timeframes, ordered, lock) | New adviser action per term/quarter: confirm each subject's duration (whole year / one semester), lock the quarter, reopen with reason | Belongs to the backend as a per-section, per-term state. Keep the ordering rule and the "reminder, not a lock" banner. |
| Direct grade entry | New adviser screen/tab for part-time subjects, writing a grade set with a source label and audit | Reuse the "one subject, whole semester/year" identity rule. |
| Grade matrix | Advisory matrix page (students × subjects × terms) | Read-only by default; override through an audited action with a reason. |
| Rename / delete subject | Server-side subject identity operations (UID based) | Must update curriculum/class links, not create duplicates. |
| Rankings | New advisory rankings view | Same completeness rules: no provisional ranking, quarter rankings from quarter data. |
| Awardees + certificates | New advisory awardees view + server PDF (2 per A4 page) | Honors criteria must be section-configurable, stored server-side. |
| Performance dashboard | New advisory analytics view (server aggregates) | Charts can stay client-side from server aggregates. |
| SF-9 report cards | Extend the existing **report card** print (mis-25) with observed values and attendance | The MIS already prints per-student and per-section report cards. Add the values/attendance tab and the gate (quarters finalized). |
| SF-10 matrix export | Server export endpoint, only if an external registrar tool still needs it | Otherwise keep as a server PDF/record view. |
| Override log | Existing pattern: an audit table + a read-only tab | Widen the action list to the adviser actions in B.12. |
| Adviser settings (honors, attendance months/school days, language groups, subject order, logos, DepEd details) | New per-section settings, or school-level defaults with section overrides | Honors criteria and attendance structure are policy data; store them, do not hard-code. |
| Data health | Server validation + a read-only health page | Keep the severity model (critical / warning / notice) and the plain-language fix hints. |
| Backup / restore / 30-minute reminder / yearly reset | **Drop.** | The MIS has a database, backups and school-year rollover. Keep only the idea of a yearly rollover. |
| Local login, superuser bypass | **Drop.** | MIS auth. |
| LocalStorage, Tauri shell, installers | **Drop.** | Browser only. |
| Storage meter (5 MB quota) | **Drop.** | Not meaningful with a server. |

## D.3 Rules that must survive the move

1. Grades are computed on the server; the browser may preview but never owns the number.
2. Missing data never becomes a zero.
3. A subject is one identity across terms; renames must not split it.
4. Finals, honors, promotion and SF-9 wait for complete data.
5. Every manual grade change carries an actor, a reason and a before/after value.
6. Quarter finalization is ordered and reversible with a reason.
7. The adviser's section is the unit of consolidation; the teacher's class is the unit of entry.
8. Report printing must work on macOS Safari/Chrome, Windows Chrome/Edge, iPad Safari and Android Chrome.

---

# PART E — ACCEPTANCE CHECKLISTS

## E.1 Teacher grading side

- [x] Teacher can create a class record for one subject and one section in the active school year.
- [x] The grid accepts only scores within the perfect score, and shows totals, weighted percentages, initial, final and remarks.
- [x] Keyboard-only entry works: arrows, Enter, Tab, Shift+Tab, Escape.
- [x] Undo/redo restores the previous score state.
- [x] Adding, editing, reordering and deleting an assessment behaves as described, including score cleanup.
- [x] Reassessment shows original and effective scores and follows the chosen policy.
- [x] A grade adjustment needs a reason and appears in a log with before/after.
- [x] Dropped and Transferred learners keep their data but leave the grid and any export.
- [x] The class record prints and downloads with school details and signature lines.
- [x] A TSEK file with an unknown LRN is refused as a whole, with the offending learners named.
- [x] A learner with no TSEK result is left blank, not zero.

## E.2 Adviser workstation

- [ ] The adviser has exactly one advisory section per school year, and its roster is the masterlist.
- [x] Subject grades reach the matrix without a file upload, and match learners by LRN.
- [x] A grade for an unknown LRN is reported as a data-health notice naming the learner.
- [x] Composite subjects (Languages, MAPEH) show components and a whole-number composite.
- [x] SHS subjects show only in their semester's quarters once the quarter is finalized.
- [x] Finalization is refused while an earlier quarter with grades is unfinalized.
- [x] Reopen unlocks the quarter and logs the reason; re-finalizing does not ask every subject again.
- [x] Finals stay blank until the needed quarters exist; ranking and honors skip provisional rows.
- [x] Promotion is Promoted / Retained / To be Finalized, with a manual override.
- [x] Rankings, awardees and certificates follow the honors criteria and the minimum-grade rule.
- [x] SF-9 download is blocked until every quarter is finalized; preview still works.
- [x] SF-9 includes observed values and attendance.
- [x] Every override, rename, delete and finalize appears in the override log with a reason.
- [x] Printing works on the four device classes.

advisers can have 2 sections if needed

---

# PART F — LIMITS AND CAUTIONS

1. **No real roles.** The desktop app has two workspaces and one local login. Do not copy that model into the MIS; use the MIS roles (admin, registrar, cashier, teacher, accountant, hr).
2. **The app is not an official DepEd product.** It implements DepEd policy as its authors understood it. Confirm the tables and rules against current orders before they drive promotion or reporting.
3. **Student data is personal data.** Never put real LRNs, names or grades in fixtures, tests, screenshots or third-party tools.
4. **Some in-app copy is stale.** The About screen still lists SQLite, Drizzle and Zustand, while the code uses localStorage and React context. Trust the code, not the marketing text.
5. **The client-side PDF stack is desktop-friendly, not browser-neutral.** Rebuild reports as server PDFs in the MIS, as the migration prompt requires.
6. **Known maintainability hotspot.** `ClassManagerView` is about 4,900 lines. Do not port its structure; port its behaviour.
7. **Version drift.** This reference covers app version 2.0.6 and archive format 1.0. Re-read the source before a cutover if the version changes.
