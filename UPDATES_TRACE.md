# Project updates trace

This file is a running record of every change made in this MIS copy. It covers:
1. Changes made by Tim during our GradeApp teacher-side migration and adviser work.
2. Changes that were already in the working tree when we started (not ours).

It is separate from `WORK_LOG.md` (daily notes) and the existing project markdown files. Do not commit passwords, tokens or real learner data here.

- Workspace: `C:\Users\Admin\.config\freebuff-desktop\local-projects\f71b3449-3cd2-4c10-ba24-0e1e97f8e591` (CONNET MIS copy; folder junction `PROJECT MIS`)
- Repos: root frontend repo (base `3d82ded`) and nested `mis-backend` repo (base `4bf291e`)
- Status: all changes below are uncommitted; the tree was left dirty on purpose.

---

## 1. Our changes

### 2026-12-14

**A.6 Mastery reassessment**
- Backend:
  - `app/Support/ReassessmentPolicy.php` — server-side effective score and mastery rules.
  - `app/Models/ClassReassessmentSetting.php` — per-class reassessment settings.
  - `app/Http/Controllers/ReassessmentSettingsController.php`, `app/Http/Requests/UpdateReassessmentSettingsRequest.php` — update endpoint `PUT api/mis/classes/{id}/quarters/{quarter}/reassessment`.
  - Migrations: `2026_12_14_200000_add_reassessment_columns_to_grading_tables.php`, `2026_12_14_200001_create_class_reassessment_settings_table.php`.
  - Changes in `GradingActivity`, `GradingScore`, `ClassRecordSheet`, `ClassRecordResource`, `GradingActivityResource`, `GradingActivity` model/resource, grading requests, `routes/api.php`.
  - Tests: `tests/Feature/ReassessmentTest.php` (11 cases); `tests/Feature/Concerns/InteractsWithGrading.php` updated.
- Frontend:
  - `src/utils/reassessmentDisplay.js` (+ `.test.js`), score table and settings form in `ClassRecordView.vue`, API calls in `gradingService.js`.
  - Reassessment panel is collapsible (starts closed, Show/Hide button with `aria-expanded`).
  - Score-too-high warning modal in `ClassRecordView.vue`; helper `isScoreAboveHighest` in `src/utils/scoreGrid.js`.

**Local dev setup**
- `mis-backend/.env` database points to this copy; `php artisan migrate` run.
- Tests repaired because they were red before our work: `SchoolYearActiveTest`, `TermActiveTest`, `TeacherAccessTest`, `AccountantAccessTest`, `MobileAccessTest`.

### 2026-12-15

**A.7 Grade adjustment — built, then removed**
- Files, routes, migration, tests and UI deleted at Boss's request. Migration rolled back. No A.7 code remains.

**A.12 Reports & Print**
- Route `my-classes/classes/:classId/reports` (`CLASS_REPORTS_ROUTE_NAME` `ClassReports`); wired in `routeNames.js`, `routeRoles.js`, `routeRoles.test.js`, `router.js`.
- New `src/views/ClassReportsView.vue` and `src/utils/classReportsDisplay.js` (+ `.test.js`).
- Shows learner progress card, difficulty/passing ratios, class grade summary, signature block, Export CSV (uses `classRecordCsv.js`) and Print/Save PDF. Button on the class record toolbar.

**A.1 Class analytics**
- Backend: `GET api/mis/classes/{id}/quarters/{quarter}/analytics` in `ClassAnalyticsController.php`; logic in `app/Support/ClassAnalytics.php`.
- Stats: learners, average, passing/failing rate, highest/lowest, completion, missing marks, grade distribution.
- Alert lists: failing grades (below 75, every quarter), needs support (75–78), improving and declining since the previous quarter from Q2 onward (cutoff ±1; +1 improvement counts as improving).
- Frontend: `src/components/ClassAnalyticsPanel.vue`, collapsible on the class record page. Restyled with stat cards, white alert cards, trend pills and scaled distribution bars.
- Tests: `tests/Feature/ClassAnalyticsTest.php` (5 cases).

**A.14 Roster export for TSEK**
- Backend: `GET api/mis/classes/{id}/roster-export?format=json|text&include_inactive=1` in `RosterExportController.php`.
- JSON format `SRPHS_CLASS_ROSTER` v1.0. Export is blocked if a learner has a missing, bad or duplicate LRN, and the error names the learner.
- Frontend: "TSEK roster" and "Roster text" buttons on `ClassListView.vue`; service `fetchClassRosterExport` in `classListService.js`; download helpers in `src/utils/fileDownload.js`.
- Tests: `tests/Feature/RosterExportTest.php`.

**A.9 TSEK score import**
- Backend: `POST api/mis/classes/{id}/quarters/{quarter}/tsek-preview` and `.../tsek-import`; files `TsekImportController.php`, `TsekScoreFile.php`, `PreviewTsekImportRequest.php`, `ImportTsekScoresRequest.php`.
- Validation: unknown LRN blocks the whole import; grade level and section must match; subject and school year only warn; raw points only; missing, incomplete, review-flagged or invalid rows stay blank. Category map WW/PT/QE to ww/pt/qa. Imported activities store source, exam code, export time and import time.
- Migration: `2026_12_15_200000_add_tsek_source_to_grading_activities.php` applied.
- Frontend: `TsekImportModalView.vue`, "Import TSEK scores" button on the class record page, API calls in `gradingService.js`.
- Tests: `tests/Feature/TsekImportTest.php`.

**Record and resource additions**
- Student rows in `ClassRecordSheet.php` include `gender`.
- `GradingActivityResource.php` includes `source`, and `GradingActivity.php` stores the source fields.

**Access test updates**
- `TeacherAccessTest.php`: added `GET api/mis/my-advisory-sections` and the four new teacher routes (roster-export, analytics, tsek-preview, tsek-import).
- `AccountantAccessTest.php` (`CHECKED_ROUTE_COUNT = 259`) and `MobileAccessTest.php` (`CHECKED_ROUTE_COUNT = 329`) updated for the new routes.
- `TeacherAccessTest.php` (`CHECKED_ROUTE_COUNT = 314`) matches the current route table.

**B.1 Advisory sections — multiple advised sections, one account**
- Model: one user account with the teacher role. "Adviser" is stored on the section (`sections.adviser_id`), not as a separate role. Admin or registrar sets the role on the account and the adviser on the section.
- Backend:
  - `GET api/mis/my-advisory-sections` — lists the advised sections of the signed-in teacher for a school year, ordered by id. Admins and registrars can pass `teacher_id` to view a teacher's list.
  - `GET api/mis/my-advisory-section` — now accepts `section_id` so a teacher with two advised sections can pick which one to show. A section that is not theirs returns 422 with "The selected section is not your advisory section." Existing behavior without `section_id` still returns the first advised section.
  - Files: `app/Http/Requests/ListAdvisorySectionsRequest.php` (new), `ShowAdvisorySectionRequest.php`, `ClassListController.php`, `routes/api.php`.
  - Tests: `AdvisorySectionTest.php` expanded to 17 cases (list only advised sections, empty list, admin view, two advised sections picked by `section_id`, foreign section 422).
- Frontend:
  - `classListService.js`: new `fetchAdvisorySections`.
  - `MyClassesView.vue`: loads the section list, picks the first section by default, and reloads the advisory block when the selection changes.
  - `AdvisorySectionBlock.vue`: shows a "Section" dropdown in the header only when the teacher has more than one advised section.
- Checks: backend tests 39 passed (2887 assertions) across `AdvisorySectionTest`, `TeacherAccessTest`, `AccountantAccessTest`, `MobileAccessTest`; `npm run build` passed.

**B.2 Masterlist - step 1: read-only profile fields**
- Decisions from Boss: only the registrar can enroll learners; the adviser cannot add, edit or delete masterlist learners. Bulk paste is deferred (possible future registrar tool).
- Backend: `RosterStudentResource.php` adds `birth_date` (`Y-m-d` or null) after `lrn`, so `my-advisory-section` and class rosters return it.
- Tests: `InteractsWithClassLists.php` `ROSTER_ROW_KEYS` adds `birth_date`; `AdvisorySectionTest` checks the value.
- Frontend: `rosterDisplay.js` adds `PROFILE_COLUMNS` (Birthdate, Age), `hasProfileFields`, `calculateAge`; `buildRosterColumns(isGuardianVisible, isProfileVisible)` keeps the old default. `MyClassesView.vue` turns profile columns on for the advisory roster. `AdvisorySectionBlock.vue` shows a Program row; `classListDisplay.js` builds `programText`.
- Docs: `mis-backend/AGENTS.md` roster_row key list updated.
- Checks: backend `AdvisorySectionTest`, `ClassRosterTest`, `ClassRosterAccessTest`, `RosterExportTest`, `TsekImportTest`: 66 passed (261 assertions). Frontend `rosterDisplay.test.js`, `classListDisplay.test.js`: 20 passed. `npm run build` passed. New UI not viewed in a browser.

**B.6 Grade matrix - read-only step**
- Backend: new `GET api/mis/my-advisory-grade-matrix` (`ClassListController::showAdvisoryGradeMatrix`) with the same query and access rules as `my-advisory-section`. New `app/Support/AdvisoryGradeMatrix.php` builds the matrix from submitted quarter grade snapshots for the advised section's curriculum entries: periods `final` plus each quarter (`Term n` for trimester years), subject columns, per-subject quarter grades and final grade, general average per period (only when every in-scope subject has a grade), and final rank (only complete finals, ties share a rank). Latest enrollment section wins for moved students.
- Access tests: `TeacherAccessTest` adds the route to `TEACHER_ROUTES`; `AccountantAccessTest` `CHECKED_ROUTE_COUNT = 260`; `MobileAccessTest` `CHECKED_ROUTE_COUNT = 330`. `mis-backend/AGENTS.md` adds the endpoint note.
- Tests: new `tests/Feature/AdvisoryGradeMatrixTest.php` (8 cases: no advisory null, JHS matrix values, incomplete quarter nulls, tied ranks, trimester periods, foreign section 422, SHS missing term 422, roster scoping).
- Frontend: `classListService.js` adds `fetchAdvisoryGradeMatrix`; new `src/utils/advisoryMatrixDisplay.js` (+ `.test.js`) for tabs, rows and student detail; new `src/components/AdvisoryGradeMatrixBlock.vue` shows period tabs, matrix table and a student detail modal. `MyClassesView.vue` loads the matrix with the advisory section and shows the panel below the advisory block.
- Checks: backend `AdvisoryGradeMatrixTest`, `AdvisorySectionTest`, `TeacherAccessTest`, `AccountantAccessTest`, `MobileAccessTest`: 47 passed (2935 assertions). Frontend `advisoryMatrixDisplay.test.js`: 7 passed. `npm run build` passed. New UI not viewed in a browser.

### 2026-12-17

**Statutory deduction payment schedule (semi-monthly)**
- Migration `2026_12_17_000000_add_statutory_pay_mode_to_payroll_settings.php`: adds `payroll_settings.statutory_pay_mode` (`split` default, `first`, `second`). Applied locally.
- Backend: `PayrollSettings` constants and fillable field; `UpdatePayrollSettingsRequest` validates the mode; `PayrollSettingsResource` returns it; `PayrollRunBuilder::statutoryShare()` pays the full monthly SSS/PhilHealth/Pag-IBIG employee and employer shares on the first or second cut-off when chosen, or splits them as before with `split`. No route change.
- Frontend: `PayrollRunsView.vue` settings card adds the Statutory deductions (semi-monthly) select; `payrollRunDisplay.js` adds `STATUTORY_PAY_MODE_OPTIONS` and `buildPayrollSettingsPayload(settingsForm)` takes one form object (also carries `statutory_pay_mode`); `payrollRunDisplay.test.js` updated.
- Tests: `PayrollRunTest` adds whole-on-first, whole-on-second and settings validation cases (11 cases total). Backend selected run 24 passed (752 assertions); frontend selected run 26 passed; `npm run build` passed.
- Note: an earlier recurring-item Payment schedule change was reverted; it was based on a wrong reading of the request.

**Payroll engine (frontend only)**
- New route `PAYROLL_ENGINE_ROUTE_NAME` `PayrollEngine` at `/payroll/engine`, roles `HR_ROLES`, nav item "Payroll engine" first in the Payroll group. Nav items for Statutory tables, Pay schedules, Pay item types and Holidays removed (routes kept).
- New views: `PayrollEngineView.vue` (tabs Pay rules, Employee pay, Statutory tables, Pay schedules, Pay item types, Holidays), `PayrollRulesPanelView.vue` (settings form moved from `PayrollRunsView.vue`), `PayrollEmployeePayPanelView.vue` (employee picker, pay rows, bank account panel, pay schedule, recurring items, loans, Change rate / Change pay details), `PayrollPayDetailsModalView.vue` (edits pay fields through `PUT /hr/employees/{id}/pay-details`, a pay-only endpoint added because the old save checked and sent the full employee form and failed on hidden employee fields).
- Employee side cleared of financial concerns: `HrEmployeeDetailView.vue` drops the Pay, Recurring items and Loans tabs (now Personal, Employment, Government IDs, Documents, Contracts, History); `HrEmployeeFormModalView.vue` drops the Pay section. Stored pay values stay in the employee form state, so an update keeps them.
- Updated tests: `navConfig.test.js`, `routeRoles.test.js` for the new route and nav order.

**Payroll Phase 3: payslips and payroll register (frontend only)**
- New routes `PAYROLL_RUN_PAYSLIPS_ROUTE_NAME` `PayrollRunPayslips` (`/payroll/runs/:runId/payslips`, optional `?employee=<payroll run item id>` for one employee) and `PAYROLL_RUN_REGISTER_ROUTE_NAME` `PayrollRunRegister` (`/payroll/runs/:runId/register`), both `HR_ROLES`, no nav item, `meta.isPrintable: true` so the sidebar and top bar are hidden on print.
- `PayrollRunDetailView.vue`: "Print payslips" and "Payroll register" links in the header when the run has employees, plus a "Payslip" link on each employee row.
- New components: `PayslipSheet.vue` (portrait, print-page-statement; DRAFT watermark on a draft run; earnings, deductions with employee and employer share, employer contributions, received-by lines) and `PayrollRegisterSheet.vue` (landscape `print-page-payroll-register`; dynamic item columns driven by the run lines, TOTAL row, employer share totals, Prepared by / Reviewed by / Approved by signature lines).
- New views `PayrollRunPayslipsView.vue` (one or all payslips, page break between payslips) and `PayrollRunRegisterView.vue`; both have "Print / Save as PDF" using the browser print dialog.
- New pure helper `src/utils/payrollPrintDisplay.js` (+ test): `formatRegisterAmount`, `buildPayrollRegisterColumns`, `buildPayrollRegister`. New `@page payroll-register` landscape rule in `style.css`. `routeRoles.test.js` lists the two new HR routes.

### 2026-12-16

**Payroll attendance Phase 2 (RFID-linked)**
- Migration `2026_12_16_230000_create_payroll_attendance_tables.php`: adds `employees.rfid`, `payroll_settings.late_reduction_factor` and `grace_minutes`; creates `payroll_holidays`, `employee_payroll_settings`, `payroll_attendance_days`, `payroll_attendance_scans`. Applied locally.
- Models: `PayrollHoliday`, `EmployeePayrollSetting`, `PayrollAttendanceDay`, `PayrollAttendanceScan`; `Employee` gains `rfid` and attendance/work-setting relations; `PayrollSettings` and `PayrollRunLine` gain attendance category/settings.
- Support: `EmployeeAttendanceRecorder` (RFID time in/out + debounce, logs scans), `PayrollAttendanceCalculator` (day status, reduced late deduction, grace, undertime, approved OT, holiday/rest multipliers, night differential 22:00-06:00), `HolidayCalendar` now reads `payroll_holidays`; `PayrollRunBuilder` applies attendance and adds OVERTIME, HOLIDAY_PAY and NIGHT_DIFF lines.
- Scan flow: `AttendanceController::recordScan` checks students first, then employees using the same `/api/scan` endpoint. Student/employee RFID assignment rejects cards held by the other group.
- HR routes: `GET|PUT /hr/employees/{id}/payroll-settings`, `GET /hr/employees/{id}/payroll-attendance`, `PUT|DELETE /hr/employees/{id}/payroll-attendance/{date}`, `POST /hr/employees/{id}/payroll-attendance/import`, `GET|PUT|DELETE /hr/employees/{id}/rfid`, `GET|POST /hr/payroll-holidays`, `PUT|DELETE /hr/payroll-holidays/{id}`. Payroll settings now accept `late_reduction_factor` and `grace_minutes`.
- Controllers/requests: `PayrollAttendanceController`, `EmployeePayrollSettingController`, `EmployeeRfidController`, `PayrollHolidayController`; requests `SavePayrollAttendanceDayRequest`, `SavePayrollHolidayRequest`, `UpdateEmployeePayrollSettingRequest`, `UpdateEmployeeRfidRequest`.
- Frontend: `src/services/payrollAttendanceService.js`, `src/utils/payrollAttendanceDisplay.js` (+ `.test.js`), views `PayrollAttendanceView.vue` and `PayrollHolidaysView.vue`; routes `PAYROLL_ATTENDANCE_ROUTE_NAME`, `PAYROLL_HOLIDAYS_ROUTE_NAME`; nav items Payroll attendance and Holidays under Payroll; Payroll runs settings card adds late factor and grace minutes; attendance category label.
- Tests: new `tests/Feature/PayrollAttendanceTest.php` (5 cases); access route counts updated (`PayrollSetupAccessTest` 49, `HrAccessTest` 104, `TeacherAccessTest` 339, `AccountantAccessTest` 290, `MobileAccessTest` 360). Backend selected run: 87 passed (5281 assertions). Frontend selected run: 69 passed; `npm run build` passed. UI not viewed in a browser yet.

**Adviser B.6 step 2 (no SF-10)**
- Migration `2026_12_16_200000_create_adviser_gradebook_tables.php`: `adviser_grade_overrides`, `adviser_subject_settings`, `adviser_override_logs`, `adviser_report_card_ratings`.
- Models: `AdviserGradeOverride`, `AdviserSubjectSetting`, `AdviserOverrideLog`, `AdviserReportCardRating`.
- `App\Http\Controllers\AdviserGradebookController` with `showRankings`, `saveOverride`, `renameSubject`, `hideSubject`, `saveRatings`; requests `SaveAdviserGradeOverrideRequest`, `RenameAdviserSubjectRequest`, `HideAdviserSubjectRequest`, `SaveAdviserReportCardRatingsRequest`.
- Routes (class-list role group): `GET /my-advisory-rankings`, `POST /my-advisory-grade-matrix/overrides`, `PUT /my-advisory-subjects/rename`, `PUT /my-advisory-subjects/hide`, `PUT /my-advisory-report-card-ratings`.
- `AdvisoryGradeMatrix` applies overrides, aliases and hidden subjects; adds `override_logs`, `honors`, `promotion`, `original_name`, `is_renamed`.
- Frontend: `classListService.js` adds `fetchAdvisoryRankings`, `saveAdvisoryGradeOverride`, `renameAdvisorySubject`, `hideAdvisorySubject`, `saveAdvisoryReportCardRating`; `AdvisoryGradeMatrixBlock.vue` adds override modal, Manage subjects modal and override log; `advisoryMatrixDisplay.js` adds `isQuarterPeriodKey`, `getQuarterFromPeriodKey`, `listQuarterSubjects`, `buildOverrideLogRows`.
- Access tests: `TeacherAccessTest` adds the 5 routes; `MobileAccessTest` 335; `AccountantAccessTest` 265.

**Adviser B.7 Rankings**
- Backend `App\Support\AdvisoryRankings`, `App\Support\AdvisorHonors` (default criteria and passing grade 75).
- Frontend: `AdvisoryRankingsBlock.vue`, `advisoryRankingsDisplay.js` (+ `.test.js`), wired into `MyClassesView.vue`.

**Adviser B.10 SF-9 report cards**
- `ReportCardBuilder` applies overrides/aliases/hidden subjects, adds `ratings` and `badges`; `ReportCardResource` exposes them; `ReportCardController::listSectionReportCards` adds `quarters` and `checklist`. `App\Support\AdviserRatingDefaults` holds observed values and attendance month defaults.
- Frontend: `SectionReportCardsView.vue` (checkbox list, select-all, strand filter, checklist, Preview modal, gated Download/Print, ratings modal), new `ReportCardRatingsModal.vue`, `reportCardAdviserDisplay.js` (+ `.test.js`), `reportCardDisplay.js` builds ratings grids, `ReportCardSheet.vue` prints observed values and attendance.
- Backend tests: new `tests/Feature/AdviserGradebookTest.php` (10 cases). `App\Http\Requests\ShowAdvisorySectionRequest` unchanged.

**Composite subjects (Option 1)**
- Migration `2026_12_16_210000_create_composite_subject_groups_table.php` (`composite_subject_groups`, `composite_subject_group_members`); models `CompositeSubjectGroup`, `CompositeSubjectGroupMember`; support `CompositeSubjectGroups` (`forScope`, `fuseQuarterGrade`).
- `CompositeSubjectGroupController` + `ListCompositeGroupRequest` + `SaveCompositeSubjectGroupRequest`. Routes: `GET /composite-subject-groups` (staff reads), `POST /composite-subject-groups`, `PUT /composite-subject-groups/{id}`, `DELETE /composite-subject-groups/{id}` (registry roles, same as curriculum edits). Validation: at least 2 entries, same scope (school year, grade level, strand), same term, one group per entry, unique label per scope.
- `AdvisoryGradeMatrix` adds a composite column after its last component (`key: composite:{id}`, `is_composite: true`, `component_keys`) and folds components into the composite for averages, honors and promotion; `AdvisoryRankings` inherits this. `ReportCardBuilder` replaces component rows with one composite row (fused grades and final; blank when a component is missing) and general average uses it.
- Frontend: `curriculumService.js` composite functions; `compositeGroupDisplay.js` (+ `.test.js`); `CompositeSubjectGroupModal.vue`; `CurriculumView.vue` composite section with add/edit/remove; `advisoryMatrixDisplay.js` uses subject `key`, shows composite columns and excludes composites from subject management; `AdvisoryGradeMatrixBlock.vue` does not allow overriding composite cells.
- Access tests: `TeacherAccessTest` 318, `AccountantAccessTest` 269, `MobileAccessTest` 339. Backend tests: new `tests/Feature/CompositeSubjectGroupTest.php` (5 cases).

**Payroll runs (Phase 1)**
- Migration `2026_12_16_220000_create_payroll_run_tables.php`: `payroll_settings` (net pay floor), `payroll_runs`, `payroll_run_items`, `payroll_run_lines`. Models `PayrollSettings`, `PayrollRun`, `PayrollRunItem`, `PayrollRunLine`; support `PayrollRunBuilder`.
- Routes under `/api/mis/hr` (HR_ROLES): `GET /pay-periods` (all periods for payroll with current run), `GET/PUT /payroll-settings`, `GET/POST /payroll-runs`, `GET/DELETE /payroll-runs/{id}`, `POST /payroll-runs/{id}/finalize`. Generating replaces any draft for the open period and returns a `skipped` list with each active employee's reason (different pay schedule, no pay basis, no rate, missing statutory table); the Payroll runs page shows the skipped list when no one can be included; finalized runs lock the period (status `in_payroll`) and record payroll loan payments (`EmployeeLoanPayment` source `payroll`).
- Calculation: basic pay by monthly/daily/hourly rate (working days exclude weekends and holidays); recurring items and loans from `PayrollInputFinder`; statutory shares split across periods in the month; withholding tax on period taxable pay (0 for minimum wage earners); loans last with net pay floor guard.
- Frontend: `payrollRunService.js` (+ test), `payrollRunDisplay.js` (+ test), `PayrollRunsView.vue`, `PayrollRunDetailView.vue`, routes `PayrollRuns` and `PayrollRunDetail` (`/payroll/runs`, `/payroll/runs/:runId`), nav item Payroll runs in the Payroll group. Access tests updated: `HrAccessTest` 91, `PayrollSetupAccessTest` 36 routes, `TeacherAccessTest` 326, `AccountantAccessTest` 277, `MobileAccessTest` 347.

**Docs**
- `WORK_LOG.md` kept as the daily log.
- `UPDATES_TRACE.md` (this file) started on 2026-12-15.

---

## 2. Changes that were already in the tree (not ours)

These changes were present in the working tree when our migration work started. They are not part of our sessions; treat them as someone else's in-progress work. Do not revert or edit them without the owner's approval. Some files touched by both streams contain mixed diffs; check `git diff` before changing them.

**Transmutation policy and school year recalculations**
- `mis-backend/app/Support/GradeCalculator.php` — three transmutation policies (`prior_2026`, `matatag_2026`, `none`) with DO 8 s. 2015 and MATATAG tables.
- `mis-backend/app/Support/SchoolYearGradeRecalculator.php`, `app/Support/QuarterGradeSnapshots.php`.
- Migrations `2026_12_14_100000_add_transmutation_policy_to_classes_table.php`, `2026_12_14_110000_move_transmutation_policy_to_school_years_table.php`.
- Changes across `SchoolYearController`, `SchoolYear`, `SchoolYearResource`, `StoreSchoolYearRequest`, `SchoolClass`, `GradeCalculator`, report card builder/resource, mobile grades requests/controllers, grading quarter/save-score requests, and related tests.
- Frontend: `src/utils/transmutationDisplay.js` (+ `.test.js`), `src/utils/gradeComputation.js` (+ `.test.js`), `src/utils/grade-computation.json`, `src/utils/gradingQuarters.js` (+ `.test.js`), `src/utils/reportCardDisplay.js` (+ `.test.js`), `src/components/SchoolYearFormFields.vue`, `src/views/SchoolYearsView.vue`, `src/components/ReportCardSheet.vue`, `src/components/ScoreGrid.vue`, `src/components/ScoreGridHead.vue`, `src/utils/scoreGrid.js`, `src/utils/classRecordDisplay.js` (+ `.test.js`), `.env.example`, `AGENTS.md`, `README.md`, `package.json`, `package-lock.json`.
- Backend test updates present in the tree: `ClassRecordTest`, `GradingQuarterRulesTest`, `MobileGradesTest`, `ReportCardTest`, `SchoolYearCrudTest`, `tests/Fixtures/grade-computation.json`.

**Mobile grades and report card work**
- `ShowMobileGradesRequest.php`, mobile grade controller/model changes, report card grade-year handling (`StudentGradeYears.php`), and related test edits.

**Specs, manuals and tooling**
- `GRADEAPP_FEATURE_REFERENCE.md`, `GRADEAPP_TO_MIS_MIGRATION_PROMPT.md` — migration spec and prompt.
- `MIS-Training-Manual.html`, `MIS-Training-Manual.pdf`, `manual-src/` — training manual sources.
- `report-card-jhs.png`, `report-card-sf9.png`, `scripts/browserlessCheck.mjs`.

**New helper from an earlier session**
- `src/utils/scoreHistory.js` (+ `.test.js`) — present in the tree; the related score-history audit log was parked, so it is not wired into the UI.

**Things to know about the red tests**
- Before our work, these tests failed: `SchoolYearActiveTest`, `TermActiveTest`, `TeacherAccessTest`, `AccountantAccessTest`, `MobileAccessTest`. We repaired them while adding teacher routes. The repair is mixed into the current test diffs.

---

## 3. Log rules

- Add a new dated section at the top of section 1 for each day of work.
- Put every new file and route in the day's entry.
- Put any newly found pre-existing file or change in section 2.
- Keep this file separate from `WORK_LOG.md` and from the project's own README/AGENTS files.
