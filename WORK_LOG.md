# Work log

Keep this file up to date at the end of each work day. Add the newest day at the top.
Do not commit passwords, tokens or real learner data here.

**Reminder for the next session:** Teacher-side items A.12, A.1, A.14 and A.9 are done. Adviser B.1 multiple advisory sections is done. Adviser B.2 masterlist step 1 (read-only birthdate, age, program) is done. B.6 grade matrix read-only is done. Only the registrar enrolls learners; adviser masterlist is read-only. Bulk paste is deferred. Trace file `UPDATES_TRACE.md` holds all project changes, including pre-existing ones not ours. Remaining optional teacher items: A.8 Excel import, A.13 gradebook restore, A.5 bulk paste roster.

---

## 2026-12-17 (Thursday)

### Done today

1. **Statutory deduction payment schedule (semi-monthly)**: Payroll settings now has a Statutory deductions (semi-monthly) choice: Split into 2 payments (default), Whole on the first cut-off (15th), or Whole on the second cut-off (last day). It applies to SSS, PhilHealth and Pag-IBIG (employee and employer shares). With whole on one cut-off, the full monthly contribution is deducted in that period and 0.00 in the other period. Withholding tax still follows the period taxable pay. Backend: new migration `2026_12_17_000000_add_statutory_pay_mode_to_payroll_settings.php`, `PayrollSettings.statutory_pay_mode`, request validation and resource field, and `PayrollRunBuilder::statutoryShare()`. Frontend: `PayrollRunsView.vue` settings card and `payrollRunDisplay.js` (`STATUTORY_PAY_MODE_OPTIONS`, `buildPayrollSettingsPayload(form)`). The earlier recurring-item form change was reverted because the concern is statutory deductions, not earnings.

2. **Payroll engine**: new page at `/payroll/engine` (Payroll menu, admin + hr) gathers the company-wide payroll rules and employee pay setup. Tabs: Pay rules (net pay floor, late deduction factor, grace minutes, statutory deduction pay mode; moved from Payroll runs), Employee pay (employee picker with pay details, Change pay details, Change rate, pay schedule, recurring items, loans), Statutory tables, Pay schedules, Pay item types, Holidays. The separate menu items for Statutory tables, Pay schedules, Pay item types and Holidays were removed; their routes still work. Employee detail now has only Personal, Employment, Government IDs, Documents, Contracts and History; the employee add/edit form no longer shows Pay fields (stored pay values are kept on update). New files: `PayrollEngineView.vue`, `PayrollRulesPanelView.vue`, `PayrollEmployeePayPanelView.vue`, `PayrollPayDetailsModalView.vue`. Updated: `routeNames.js`, `routeRoles.js`, `router.js`, `navConfig.js` (+ tests), `PayrollRunsView.vue`, `HrEmployeeDetailView.vue`, `HrEmployeeFormModalView.vue`, `EmployeeRateChangeModalView.vue` (pay basis hint).
3. **Change pay details save fix**: the modal checked the full employee form, so a hidden field error (for example an empty `first_name` on the Admin employee) blocked the save with "Check the highlighted fields." It now checks and sends only pay fields through the new pay-only endpoint `PUT /hr/employees/{id}/pay-details` (`UpdateHrEmployeePayDetailsRequest`, `HrEmployeeController::updatePayDetails`); stored bank account is kept when the field is left blank and refused when cleared while paying by bank. New helpers `findHrEmployeePayErrors` and `buildHrEmployeePayPayload` in `hrEmployeeForm.js`, service `updateHrEmployeePayDetails`. Route counts updated in `PayrollSetupAccessTest` (50), `HrAccessTest` (105 / hr 104), `TeacherAccessTest` (340), `AccountantAccessTest` (291), `MobileAccessTest` (361). Tests: `HrEmployeeCrudTest` 20 passed (181 assertions); access tests passed; frontend `hrEmployeeForm`, `hrEmployeeService`, `navConfig`, `routeRoles` 81 passed; `npm run build` passed. In the browser, Change pay details > Save on Admin showed "Pay details saved."
4. **Payroll Phase 3: printable payslips and payroll register**: Payroll run detail now has a "Print payslips" link (all employees in the run), a "Payroll register" link and a "Payslip" link on each employee row (one employee). The payslips page shows one printable `PayslipSheet` per employee (school header, run reference, period and pay date, employee details, gross / deductions / net, earnings table, deductions table with employee and employer share, employer contributions, received-by signature line); a draft run gets a DRAFT watermark. The register page shows a landscape `PayrollRegisterSheet`: one row per employee, columns for employee, basic pay, each extra earning, gross pay, statutory columns (SSS, PhilHealth, Pag-IBIG, withholding tax), each other deduction, total deductions, net pay and an employee signature line, plus a TOTAL row, employer share totals and Prepared by / Reviewed by / Approved by signature blocks. Both pages have "Print / Save as PDF" (browser print dialog). New routes `PAYROLL_RUN_PAYSLIPS_ROUTE_NAME` (`/payroll/runs/:runId/payslips`, optional `?employee=<item id>`) and `PAYROLL_RUN_REGISTER_ROUTE_NAME` (`/payroll/runs/:runId/register`), both HR_ROLES with `meta.isPrintable: true`, so the shell menu and top bar are hidden when printing. New files: `PayslipSheet.vue`, `PayrollRegisterSheet.vue`, `PayrollRunPayslipsView.vue`, `PayrollRunRegisterView.vue`, `payrollPrintDisplay.js` (+ test); new `print-page-payroll-register` landscape @page rule in `style.css`. Frontend only; no backend change.
5. **Attendance month and year dropdowns**: the Employee attendance month picker (browser month input) is replaced with a Month dropdown (January to December) and a Year dropdown (two years back to two years forward, plus the picked year). New helpers `MONTH_OPTIONS`, `buildAttendanceMonth`, `listAttendanceYearOptions` in `payrollAttendanceDisplay.js` (+ tests). `payrollAttendanceDisplay` 7 tests passed; `npm run build` passed; checked in the browser that both dropdowns show.

### Checks run

- Backend: `PayrollRunTest` (11 cases), `RecurringItemApplicabilityTest`, `PayrollSetupAccessTest`: 24 passed (752 assertions). Frontend: `payrollRunDisplay`, `payrollRunService`, `recurringItemDisplay`, `recurringItemForm`: 26 passed; `navConfig`, `routeRoles`, `hrEmployeeDisplay`, `hrEmployeeForm`, `employeeHistoryDisplay`: 87 passed. `npm run build` passed.

---

## 2026-12-16 (Wednesday)

### Done today

1. **Adviser B.6 step 2 (no SF-10)**: matrix grade override with required reason (teacher snapshot grade kept, original stored, logged `Grade Overridden`); subject rename per section (alias, logged `Subject Renamed`); remove subject column per section (hidden, blocked while a class quarter of that subject is submitted, logged `Subject Deleted`); matrix response now includes `override_logs`, `honors` and `promotion`. New tables `adviser_grade_overrides`, `adviser_subject_settings`, `adviser_override_logs`, `adviser_report_card_ratings` (migration applied). Overrides and aliases also apply to report cards and hidden subjects drop out of them.
2. **Adviser B.7 Rankings**: new `GET /api/mis/my-advisory-rankings` and `AdvisoryRankingsBlock.vue` on My classes (period tabs, five summary cards, search + sex filter, leaderboard). Ties share a rank; incomplete finals are not ranked; honors and promotion only on complete finals; default criteria in `AdvisorHonors` (98/90, 95/85, 90/80, passing 75).
3. **Adviser B.10 SF-9 report cards**: section report cards now return `quarters` (finalized = every class that grades the quarter has a submitted quarter), `checklist`, per-card `ratings` and `badges`. New Ratings modal saves observed values (AO/SO/RO/NO) and monthly attendance per quarter. Learner list has checkboxes, select-all, SHS strand filter, Preview modal, and Download/Print blocked while any quarter is unfinalized (names the quarters). Report card sheet prints observed values and attendance when rated.

4. **Composite subjects (Option 1)**: admin/registrar set composite groups in Curriculum per school year + grade level + strand (for example MAPEH = Music & Arts + PE & Health). New tables `composite_subject_groups`, `composite_subject_group_members` (migration applied); routes `GET /composite-subject-groups`, `POST`, `PUT/{id}`, `DELETE/{id}`; new Curriculum section and modal. The composite grade is the whole-number average of the component quarter grades, blank when any component is missing. Adviser grade matrix shows component columns plus one composite column (not overridable); the composite replaces its components in the general average, honors and rankings; SF-9 report cards show one composite row instead of the component rows.

5. **Payroll runs (Phase 1)**: Payroll > Payroll runs page (admin + hr) and detail page. Prepare a draft run for an open pay period from each employee's current rate, recurring items, statutory tables (SSS, PhilHealth, Pag-IBIG, BIR withholding; MWE exempt from tax) and active loans. Loan amortizations are reduced or deferred to keep net pay at or above the Net pay floor setting. Finalize locks the run, records payroll loan payments and moves the pay period to In payroll. Drafts can be regenerated or discarded. New tables `payroll_settings`, `payroll_runs`, `payroll_run_items`, `payroll_run_lines` (migration applied). Generating now lists every active employee skipped with the reason (other pay schedule, no pay basis, no rate, missing statutory table), and the Payroll runs page shows that list under the toolbar.
6. **Payroll attendance (Phase 2, RFID-linked)**: employees get an optional unique `rfid` card. The same `/api/scan` endpoint checks students first, then employees; an employee tap records time in/out in `payroll_attendance_days` and logs `payroll_attendance_scans` with the same debounce rule. Payroll > Payroll attendance page shows a month calendar per employee, summary chips, RFID card assign/clear, work settings (shift, break, rest days, paid leave credits), manual correction/presets (regular shift, OB, paid leave, unpaid leave), approved overtime, notes and CSV import. Payroll > Holidays page manages `payroll_holidays` (regular, special non-working). Payroll runs now apply attendance to basic pay: reduced late deduction (`late_reduction_factor`, default 0.20), grace minutes, undertime, approved OT, holiday/rest-day multipliers (1.30 / 1.50 / 1.69 / 1.95 / 2.00 / 2.60 / 3.38), night differential 22:00–06:00 at 10%, OB days, paid/unpaid leave. New tables `employee_payroll_settings`, `payroll_attendance_days`, `payroll_attendance_scans`, `payroll_holidays`; new helper `PayrollAttendanceCalculator` and `EmployeeAttendanceRecorder`; migration `2026_12_16_230000_create_payroll_attendance_tables` applied.

### Checks run

- Payroll attendance backend: `PayrollAttendanceTest` (5 cases) plus `PayrollRunTest`, payroll setup/HR/teacher/accountant/mobile access, `AttendanceScanTest`, `StudentRfidTest`: 87 passed. Frontend: `payrollAttendanceDisplay`, `payrollRunDisplay`, `payrollRunService`, `navConfig`, `routeRoles`: 69 passed. `npm run build` passed. Payroll attendance and Holidays pages not viewed in a browser yet.

- Payroll run backend: `PayrollRunTest` (7 cases) plus payroll setup/HR/period/loan/statutory access tests: 62 passed. Frontend: `payrollRunDisplay`, `payrollRunService`, `navConfig`, `routeRoles`: 64 passed. `npm run build` passed. New pages not viewed in a browser yet.
- Composite backend: `CompositeSubjectGroupTest` (5 cases) plus the adviser/access tests: 62 passed. Frontend: 31 passed incl. `compositeGroupDisplay`. `npm run build` passed. New UI not viewed in a browser yet.
- Backend: `AdviserGradebookTest` (10 cases), `AdvisoryGradeMatrixTest`, `ReportCardTest`, `TeacherAccessTest`, `MobileAccessTest`, `AccountantAccessTest` (route count 265). All passed.
- Frontend: `advisoryMatrixDisplay`, `advisoryRankingsDisplay`, `reportCardDisplay`, `reportCardAdviserDisplay`: 24 passed. `npm run build` passed.
- New UI not viewed in a browser yet.

### Next work

- Remaining adviser items: B.3 Import Grades (JSON first), B.4 SHS quarter finalization, B.5 Direct Grade Entry, B.8 Awardees/certificates, B.9 Performance dashboard, B.12 standalone log view (basic log already in matrix), B.13 adviser settings. SF-10 export (B.11) is on hold as experimental.

---

## 2026-12-15 (Tuesday)

### Done today (continued)

1. **A.7 Grade adjustment** started, then removed at Boss's request. Files, routes, migration, tests and UI were deleted and the migration was rolled back.
2. **A.12 Reports & Print** added (`ClassReportsView.vue`, route `my-classes/classes/:classId/reports`, helper `classReportsDisplay.js`):
   - learner progress card with a learner picker
   - assessment difficulty and passing ratios table
   - class grade summary table
   - signature block, Export CSV and Print / Save PDF buttons
   - button on the class record page
3. **A.1 Class analytics** added: endpoint `GET api/mis/classes/{id}/quarters/{quarter}/analytics` and collapsible panel on the class record page. Shows learners, average, passing/failing rate, highest/lowest, completion, missing marks and grade distribution.
4. **A.14 Roster export for TSEK** added: endpoint `GET api/mis/classes/{id}/roster-export?format=json|text`, buttons on the class list page. JSON follows `SRPHS_CLASS_ROSTER` v1.0. It blocks export when a learner has a missing, bad or duplicate LRN and names the learner.
5. **B.1 Advisory sections started** with one-account model: role stays teacher, adviser is stored on the section. New `GET /api/mis/my-advisory-sections` lists advised sections; `GET /api/mis/my-advisory-section` accepts `section_id`; My classes shows a Section dropdown when the teacher advises more than one section. New `UPDATES_TRACE.md` logs all changes (ours and pre-existing).
6. **A.9 TSEK score import** added: endpoints `POST api/mis/classes/{id}/quarters/{quarter}/tsek-preview` and `.../tsek-import`, dialog on the class record page. Unknown LRN blocks the whole import. Grade level and section must match. Subject and school year only warn. Raw points only. Missing, incomplete, review-flagged or invalid rows stay blank. Category maps WW/PT/QE to ww/pt/qa. Imported activities store the TSEK source, exam code, export time and import time. New migration `2026_12_15_200000_add_tsek_source_to_grading_activities` applied.
6. Record rows now include `gender` (for reports). Activity resource now includes `source`.
7. **Analytics alert lists** added to Class analytics: failing learners alert (below 75, every quarter), needs support (grade 75–78), and from Quarter 2 onward improving and declining learners compared with the previous quarter (cutoff is a change of 1 point). Backend: `ClassAnalytics.php` only, no new tables. Tests: `ClassAnalyticsTest` 5 passed; `npm run build` passed.

8. **B.2 Masterlist step 1** added: advisory roster now shows Birthdate, Age and Program (from section program). Backend `RosterStudentResource` adds `birth_date`. Boss decided only the registrar enrolls learners, so the adviser gets no add/edit/delete on the masterlist. Bulk paste is deferred. Checks: backend 66 passed, frontend 20 passed, build passed.

9. **B.6 Grade matrix (read-only)** added: `GET api/mis/my-advisory-grade-matrix` builds a students × subjects matrix from submitted quarter grades for the advised section, with Final Grades and quarter tabs, general average and rank. New `AdvisoryGradeMatrix` support class and `AdvisoryGradeMatrixTest` (8 cases). Frontend: `AdvisoryGradeMatrixBlock.vue` shown below the advisory block on My classes, with a per-student grades modal. Checks: backend 47 passed, frontend 7 passed, build passed. UI not viewed in a browser.

### Checks run

- Backend: `RosterExportTest`, `ClassAnalyticsTest`, `TsekImportTest` and related grading tests: 102 passed (428 assertions).
- Frontend: `classReportsDisplay`, `classRecordDisplay`, `reassessmentDisplay`, `scoreGrid`, `routeRoles`: 56 passed. `npm run build` passed.
- Dev servers restarted earlier; preview tab open. New screens were not viewed in a browser yet.

---

## 2026-12-14 (Monday)

### Where we work

- Project folder: `C:\Users\Admin\.config\freebuff-desktop\local-projects\f71b3449-3cd2-4c10-ba24-0e1e97f8e591`
- Same folder, easy name: `C:\Users\Admin\.config\freebuff-desktop\local-projects\PROJECT MIS` (a junction, not a copy).
- This is the CONNET copy of the MIS. Do **not** use `D:\grok_bot` or the older `ddf9780c-...` copy.
- Spec: `GRADEAPP_FEATURE_REFERENCE.md`. Teacher side only. Adviser features are not started.

### Done today

1. **Mastery-based reassessment (spec item A.6)** — done on backend and frontend.
   - Backend: settings per class and quarter, "allows reassessment" flag per activity, a second score per score row, and the server picks the effective score. New files include `app/Support/ReassessmentPolicy.php`, `app/Models/ClassReassessmentSetting.php` and two migrations dated `2026_12_14_200000` and `2026_12_14_200001`.
   - Route: `PUT api/mis/classes/{id}/quarters/{quarter}/reassessment`.
   - Frontend: `src/utils/reassessmentDisplay.js`, settings form and score table in `ClassRecordView.vue`, save calls in `gradingService.js`.
   - Tests: `tests/Feature/ReassessmentTest.php` (11 cases). Full backend suite passed: 3780 tests.
2. **Reassessment panel is now collapsible** (`ClassRecordView.vue`). It starts closed, shows a thin bar with a Show/Hide button, and opens with `aria-expanded`.
3. **Score-too-high warning modal** (`ClassRecordView.vue`, `src/utils/scoreGrid.js`).
   - New helper `isScoreAboveHighest(scoreText, highestScore)`.
   - Typing a score above the HPS opens a small modal: "Score is too high … Enter 20 or less." One OK button.
   - Works in the score grid and the reassessment table. The old inline cell error still blocks the save.
4. **Local dev setup fixed.** `mis-backend/.env` now points `DB_DATABASE` to this copy. Ran `php artisan migrate`; the two reassessment migrations applied.
5. **Repaired tests that were red before our work:** `SchoolYearActiveTest`, `TermActiveTest`, `TeacherAccessTest`, `AccountantAccessTest`, `MobileAccessTest`.
6. **Folder link "PROJECT MIS"** made next to the project. Both paths open the same files.

### Checks run today

- `npm run build` — passed (last run 21:32).
- `npx vitest run src/utils/scoreGrid.test.js` — 7 passed.
- `npx vitest run src/utils/reassessmentDisplay.test.js src/utils/classRecordDisplay.test.js` — 18 passed.
- `php artisan test` — 3780 passed, 24825 assertions (earlier today).
- Browser check in the Preview tab: login page loads; class record page loads; reassessment panel opens and closes with Show/Hide; typing 25 in "Quiz 1" (HPS 20) showed the warning modal; 15 showed no modal.

### Not checked yet

- The warning modal's **OK** button was not clicked with a real mouse in the browser, because automated mouse clicks did not reach the page. A script click closed it. Please confirm by hand.
- The 403 errors on the dashboard widgets are from the admin account having no access to them, not from our changes.

### Next work (in order)

1. **A.7 Grade adjustment with audit log**: original score, adjusted score, difference, split by WW/PT/QA, reason, actor, timestamp, and a log view.
2. **A.8 Excel import** of scores.
3. **A.9 TSEK import.**
4. Then the rest of the teacher list in `GRADEAPP_FEATURE_REFERENCE.md` section A.
5. Adviser features: not started, as agreed.

### Things to remember

- No commits or pushes yet. `git status` shows 23 changed files and about 18 new files. All of it is uncommitted work.
- `src/utils/classRecordDisplay.js` uses `effective_score` from the server for the on-screen grade.
- Admin login is read-only on the class record page (needs the teacher role). Use a teacher account to test editing.
- Dev servers: backend `php artisan serve --host=127.0.0.1 --port=8000`, frontend `npm run dev` (port 5173).
