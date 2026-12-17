import {
  COMPONENTS,
  computeQuarterGrade,
  formatHundredths,
  sumComponentTotals,
  toTenths,
} from '@/utils/gradeComputation.js'
import { buildReassessmentSettings, isMasteredScore, resolveEffectiveScore } from '@/utils/reassessmentDisplay.js'
import { buildCellKey, findScoreError } from '@/utils/scoreGrid.js'
import { formatEnrollmentStudentName } from '@/utils/enrollmentDisplay.js'
import { formatDisplayDate } from '@/utils/dateDisplay.js'
import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'

export const COMPONENT_LABELS = Object.freeze({
  ww: 'Written work',
  pt: 'Performance task',
  qa: 'Quarterly assessment',
})

export const GRADE_COLUMNS = Object.freeze(
  [
    { key: 'initial_grade', label: 'Initial' },
    { key: 'quarterly_grade', label: 'Quarterly' },
    { key: 'remarks', label: 'Remarks' },
  ].map((column) => Object.freeze(column)),
)

export const PASSING_GRADE = 75

const PASSED_REMARK = 'Passed'
const FAILED_REMARK = 'Failed'
const SUMMARY_LABELS = Object.freeze({ total: 'Total', percentage: 'P.S.', weighted: 'W.S.' })
const TENTHS_PER_POINT = 10

const STATUS_SUBMITTED = 'submitted'
const ACTION_LABELS = Object.freeze({ submitted: 'Submitted', reopened: 'Reopened' })
const SUBMITTED_CHIP_CLASS = 'bg-success-soft text-success'
const DRAFT_CHIP_CLASS = 'bg-neutral-soft text-neutral'
const DRAFT_TEXT = 'Not submitted yet.'
const DATE_LENGTH = 10
const WEIGHT_SEPARATOR = ' · '

function listRows(rowList) {
  return Array.isArray(rowList) ? rowList.filter((row) => row !== null && typeof row === 'object') : []
}

function listActivities(classRecord) {
  return listRows(classRecord?.activities)
}

function formatWeight(weights, component) {
  const weightValue = weights?.[component]
  return weightValue === undefined || weightValue === null ? NO_VALUE_LABEL : `${weightValue}%`
}

export function buildWeightsText(weights) {
  if (weights === null || typeof weights !== 'object') return NO_VALUE_LABEL
  return COMPONENTS.map((component) => `${component.toUpperCase()} ${formatWeight(weights, component)}`).join(
    WEIGHT_SEPARATOR,
  )
}

export function buildSummaryColumns(component) {
  return Object.freeze(
    Object.keys(SUMMARY_LABELS).map((summaryKey) =>
      Object.freeze({ key: `${component}_${summaryKey}`, label: SUMMARY_LABELS[summaryKey] }),
    ),
  )
}

const SUMMARY_COLUMN_KEYS = Object.freeze(
  COMPONENTS.flatMap((component) => buildSummaryColumns(component).map((summaryColumn) => summaryColumn.key)),
)

export function groupActivityColumns(activities, weights) {
  const activityList = listRows(activities)
  return COMPONENTS.map((component) => ({
    component,
    label: COMPONENT_LABELS[component],
    weightText: formatWeight(weights, component),
    summaryColumns: buildSummaryColumns(component),
    activities: activityList.filter((activity) => activity.component === component),
  }))
}

function formatScoreTotal(rawTenths) {
  const wholePart = Math.floor(rawTenths / TENTHS_PER_POINT)
  const tenthPart = rawTenths % TENTHS_PER_POINT
  return tenthPart === 0 ? String(wholePart) : `${wholePart}.${tenthPart}`
}

function buildRemark(quarterlyGrade) {
  if (quarterlyGrade === null || quarterlyGrade === undefined || quarterlyGrade === '') return NO_VALUE_LABEL
  const gradeValue = Number(quarterlyGrade)
  if (Number.isNaN(gradeValue)) return NO_VALUE_LABEL
  return gradeValue >= PASSING_GRADE ? PASSED_REMARK : FAILED_REMARK
}

function buildBlankGrades() {
  const columnKeys = [...SUMMARY_COLUMN_KEYS, ...GRADE_COLUMNS.map((gradeColumn) => gradeColumn.key)]
  return Object.fromEntries(columnKeys.map((columnKey) => [columnKey, NO_VALUE_LABEL]))
}

function toScoreTenths(scoreText) {
  if (scoreText === null || scoreText === undefined || String(scoreText).trim() === '') return null
  const scoreValue = Number(scoreText)
  return Number.isFinite(scoreValue) ? Math.round(scoreValue * TENTHS_PER_POINT) : null
}

function sumComponentScoreTenths(classRecord, studentRow) {
  const tenthsByComponent = Object.fromEntries(COMPONENTS.map((component) => [component, 0]))
  const componentByActivityId = new Map(
    listActivities(classRecord).map((activity) => [activity.id, activity.component]),
  )
  for (const scoreEntry of listRows(studentRow.scores)) {
    const component = componentByActivityId.get(scoreEntry.activity_id)
    if (!component) continue
    const effectiveText = scoreEntry.effective_score ?? scoreEntry.score
    tenthsByComponent[component] += toScoreTenths(effectiveText) ?? 0
  }
  return tenthsByComponent
}

function buildEffectiveScoreTexts(studentRow, classRecord, scoreDraft) {
  const settings = buildReassessmentSettings(classRecord?.reassessment)
  const reassessmentByActivityId = new Map(
    listRows(studentRow.scores).map((scoreEntry) => [scoreEntry.activity_id, scoreEntry.reassessment_score]),
  )
  const scoreTextByActivityId = readScoreTexts(studentRow, classRecord, scoreDraft)
  const effectiveTextByActivityId = {}
  for (const activity of listActivities(classRecord)) {
    const originalText = String(scoreTextByActivityId?.[activity.id] ?? '')
    const reassessmentText = reassessmentByActivityId.get(activity.id) ?? ''
    const isMastered = isMasteredScore(originalText, activity.highest_possible_score, settings.mastery_threshold)
    const canReassess = settings.is_enabled && activity.allows_reassessment && !isMastered
    effectiveTextByActivityId[activity.id] = canReassess
      ? resolveEffectiveScore(originalText, String(reassessmentText ?? ''), settings.policy)
      : originalText
  }
  return effectiveTextByActivityId
}

function buildServerGrades(studentRow, classRecord) {
  const totalTenthsByComponent = sumComponentScoreTenths(classRecord, studentRow)
  const grades = {
    initial_grade: studentRow.initial_grade ?? NO_VALUE_LABEL,
    quarterly_grade:
      studentRow.quarterly_grade === null || studentRow.quarterly_grade === undefined
        ? NO_VALUE_LABEL
        : String(studentRow.quarterly_grade),
    remarks: buildRemark(studentRow.quarterly_grade),
  }
  for (const component of COMPONENTS) {
    grades[`${component}_total`] = formatScoreTotal(totalTenthsByComponent[component])
    grades[`${component}_percentage`] = studentRow[component]?.percentage ?? NO_VALUE_LABEL
    grades[`${component}_weighted`] = studentRow[component]?.weighted ?? NO_VALUE_LABEL
  }
  return grades
}

function readScoreTexts(studentRow, classRecord, scoreDraft) {
  const scoreTextByActivityId = {}
  for (const activity of listActivities(classRecord)) {
    scoreTextByActivityId[activity.id] = scoreDraft[buildCellKey(studentRow.student_id, activity.id)] ?? ''
  }
  return scoreTextByActivityId
}

function hasInvalidScore(scoreTextByActivityId, classRecord) {
  return listActivities(classRecord).some(
    (activity) => findScoreError(scoreTextByActivityId[activity.id], activity.highest_possible_score) !== '',
  )
}

function buildLiveGrades(studentRow, classRecord, scoreDraft) {
  const scoreTextByActivityId = readScoreTexts(studentRow, classRecord, scoreDraft)
  if (hasInvalidScore(scoreTextByActivityId, classRecord)) return buildBlankGrades()
  const totals = sumComponentTotals(classRecord.activities, buildEffectiveScoreTexts(studentRow, classRecord, scoreDraft))
  const quarterGrade = computeQuarterGrade(totals, classRecord.weights, classRecord.transmutation?.policy)
  const grades = {
    initial_grade: formatHundredths(quarterGrade.initial_grade),
    quarterly_grade: String(quarterGrade.quarterly_grade),
    remarks: buildRemark(quarterGrade.quarterly_grade),
  }
  for (const component of COMPONENTS) {
    grades[`${component}_total`] = formatScoreTotal(totals[component].rawTenths)
    grades[`${component}_percentage`] = formatHundredths(quarterGrade[`${component}_percentage`])
    grades[`${component}_weighted`] = formatHundredths(quarterGrade[`${component}_weighted`])
  }
  return grades
}

function buildScoreMap(studentRow) {
  const scoreByActivityId = {}
  for (const scoreEntry of listRows(studentRow.scores)) {
    scoreByActivityId[scoreEntry.activity_id] = scoreEntry.score ?? ''
  }
  return scoreByActivityId
}

function buildGradeRow(studentRow, grades) {
  return {
    key: studentRow.enrollment_id,
    studentId: studentRow.student_id,
    name: formatEnrollmentStudentName(studentRow),
    lrn: String(studentRow.lrn ?? ''),
    scoreByActivityId: buildScoreMap(studentRow),
    grades,
  }
}

export function buildGradeRows(classRecord, scoreDraft) {
  return listRows(classRecord?.students).map((studentRow) => {
    const isLive = scoreDraft !== null && scoreDraft !== undefined
    return buildGradeRow(
      studentRow,
      isLive ? buildLiveGrades(studentRow, classRecord, scoreDraft) : buildServerGrades(studentRow, classRecord),
    )
  })
}

export function filterGradeRows(gradeRows, queryText) {
  const query = String(queryText ?? '').trim().toLowerCase()
  if (query === '') return gradeRows
  return gradeRows.filter(
    (gradeRow) => gradeRow.name.toLowerCase().includes(query) || gradeRow.lrn.includes(query),
  )
}

export function buildLeftRows(classRecord) {
  return listRows(classRecord?.left_the_class).map((studentRow) =>
    buildGradeRow(studentRow, buildServerGrades(studentRow, classRecord)),
  )
}

function buildSubmittedText(classRecord) {
  const dateText = formatDisplayDate(String(classRecord.submitted_at ?? '').slice(0, DATE_LENGTH))
  const userName = classRecord.submitted_by?.name ?? NO_VALUE_LABEL
  return `Submitted by ${userName} on ${dateText || NO_VALUE_LABEL}`
}

export function buildStatusInfo(classRecord) {
  const isSubmitted = classRecord?.status === STATUS_SUBMITTED
  return {
    isSubmitted,
    label: isSubmitted ? 'Submitted' : 'Draft',
    chipClass: isSubmitted ? SUBMITTED_CHIP_CLASS : DRAFT_CHIP_CLASS,
    text: isSubmitted ? buildSubmittedText(classRecord) : DRAFT_TEXT,
  }
}

export function buildHistoryRows(history) {
  return listRows(history).map((historyEntry) => ({
    key: historyEntry.id,
    actionLabel: ACTION_LABELS[historyEntry.action] ?? NO_VALUE_LABEL,
    userName: historyEntry.user?.name ?? NO_VALUE_LABEL,
    dateText: formatDisplayDate(String(historyEntry.created_at ?? '').slice(0, DATE_LENGTH)) || NO_VALUE_LABEL,
    reasonText: historyEntry.reason ?? NO_VALUE_LABEL,
  }))
}

export function buildEmptyComponentText(components) {
  if (!Array.isArray(components) || components.length === 0) return ''
  const componentText = components.map((component) => String(component).toUpperCase()).join(' and ')
  const verbText = components.length === 1 ? 'counts' : 'count'
  return `No ${componentText} activity yet; ${componentText} ${verbText} as 0.`
}
