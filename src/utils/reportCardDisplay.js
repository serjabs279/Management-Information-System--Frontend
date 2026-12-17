import { formatEnrollmentStudentName } from '@/utils/enrollmentDisplay.js'
import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'
import { buildSubjectText } from '@/utils/classListDisplay.js'
import { buildTermLabel, TERM_TYPE_SEMESTER, TERM_TYPE_TRIMESTER } from '@/utils/termDisplay.js'
import { ATTENDANCE_MONTHS, OBSERVED_VALUES } from '@/utils/reportCardAdviserDisplay.js'

export const DESCRIPTOR_LEGEND = Object.freeze(
  [
    { descriptor: 'Outstanding', range: '90-100' },
    { descriptor: 'Very Satisfactory', range: '85-89' },
    { descriptor: 'Satisfactory', range: '80-84' },
    { descriptor: 'Fairly Satisfactory', range: '75-79' },
    { descriptor: 'Did Not Meet Expectations', range: 'Below 75' },
  ].map((legendRow) => Object.freeze(legendRow)),
)

const WHOLE_YEAR_TITLE = 'Whole year'

function isRecordObject(record) {
  return record !== null && typeof record === 'object'
}

function listRows(rowList) {
  return Array.isArray(rowList) ? rowList.filter(isRecordObject) : []
}

function pickText(textValue) {
  if (textValue === null || textValue === undefined || textValue === '') return NO_VALUE_LABEL
  return String(textValue)
}

function buildHeaderItems(reportCard) {
  const sourceCard = isRecordObject(reportCard) ? reportCard : {}
  return [
    {
      key: 'name',
      label: 'Student',
      text: isRecordObject(sourceCard.student) ? formatEnrollmentStudentName(sourceCard.student) : NO_VALUE_LABEL,
    },
    { key: 'lrn', label: 'LRN', text: pickText(sourceCard.student?.lrn) },
    { key: 'school_year', label: 'School year', text: pickText(sourceCard.school_year?.name) },
    { key: 'grade_level', label: 'Grade level', text: pickText(sourceCard.grade_level?.name) },
    { key: 'section', label: 'Section', text: pickText(sourceCard.section?.name) },
    { key: 'adviser', label: 'Adviser', text: pickText(sourceCard.adviser?.name) },
  ]
}

function buildBlockTitle(termNumber, termType) {
  if (termNumber === null || termNumber === undefined) return WHOLE_YEAR_TITLE
  return pickText(buildTermLabel(termType ?? TERM_TYPE_SEMESTER, termNumber))
}

function buildSubjectRow(subjectRow) {
  return {
    key: subjectRow.curriculum_entry_id,
    subjectText: pickText(buildSubjectText(subjectRow.subject)),
    quarterTexts: listRows(subjectRow.quarters).map((quarterEntry) => pickText(quarterEntry.grade)),
    finalText: pickText(subjectRow.final_grade),
    remarksText: pickText(subjectRow.remarks),
  }
}

function findAverage(reportCard, termNumber) {
  return listRows(reportCard.general_averages).find((averageEntry) => (averageEntry.term_number ?? null) === termNumber)
}

function buildPeriodLabel(termType, quarterNumber) {
  return termType === TERM_TYPE_TRIMESTER ? `T${quarterNumber}` : `Q${quarterNumber}`
}

function buildBlock(reportCard, termNumber) {
  const blockSubjects = listRows(reportCard.subjects).filter((subjectRow) => (subjectRow.term_number ?? null) === termNumber)
  const averageEntry = findAverage(reportCard, termNumber)
  const quarterNumbers = listRows(blockSubjects[0]?.quarters).map((quarterEntry) => quarterEntry.quarter)
  return {
    title: buildBlockTitle(termNumber, reportCard.school_year?.term_type),
    quarterNumbers,
    quarterLabels: quarterNumbers.map((quarterNumber) => buildPeriodLabel(reportCard.school_year?.term_type, quarterNumber)),
    rows: blockSubjects.map(buildSubjectRow),
    averageText: pickText(averageEntry?.average),
    descriptorText: pickText(averageEntry?.descriptor),
  }
}

function listTermNumbers(reportCard) {
  const termNumbers = listRows(reportCard.subjects).map((subjectRow) => subjectRow.term_number ?? null)
  return [...new Set(termNumbers)]
}

function pickRating(reportCard, quarter, field, key) {
  return reportCard?.ratings?.[quarter]?.[field]?.[key] ?? null
}

function buildRatingColumns(blocks) {
  return blocks.flatMap((block) =>
    block.quarterNumbers.map((quarter, index) => ({ quarter, label: block.quarterLabels[index] ?? `Q${quarter}` })),
  )
}

function buildValuesGrid(reportCard, ratingColumns) {
  return OBSERVED_VALUES.map((value) => ({
    key: value.key,
    label: value.label,
    cells: ratingColumns.map((column) => pickText(pickRating(reportCard, column.quarter, 'observed_values', value.key))),
  }))
}

function buildAttendanceRows(reportCard, ratingColumns) {
  return ATTENDANCE_MONTHS.map(({ month }) => ({
    month,
    cells: ratingColumns.map((column) => {
      const attendance = pickRating(reportCard, column.quarter, 'attendance', month)
      return {
        schoolDays: pickText(attendance?.school_days),
        daysAbsent: pickText(attendance?.days_absent),
        daysPresent: pickText(attendance?.days_present),
      }
    }),
  }))
}

function hasRatingValues(reportCard) {
  return Object.values(reportCard?.ratings ?? {}).some((rating) => {
    const hasObserved = Object.values(rating?.observed_values ?? {}).some((value) => value !== null && value !== '')
    const hasAttendance = Object.keys(rating?.attendance ?? {}).length > 0
    return hasObserved || hasAttendance
  })
}

export function buildReportCard(reportCard) {
  if (!isRecordObject(reportCard)) {
    return {
      key: '',
      studentId: null,
      programCode: null,
      programName: '',
      badges: [],
      headerItems: buildHeaderItems(null),
      blocks: [],
      ratingColumns: [],
      valuesGrid: [],
      attendanceRows: [],
      hasRatings: false,
    }
  }
  const blocks = listTermNumbers(reportCard).map((termNumber) => buildBlock(reportCard, termNumber))
  const ratingColumns = buildRatingColumns(blocks)
  return {
    key: reportCard.student?.id ?? '',
    studentId: reportCard.student?.id ?? null,
    lrn: reportCard.student?.lrn ?? '',
    programCode: reportCard.program?.code ?? null,
    programName: reportCard.program?.name ?? '',
    badges: Array.isArray(reportCard.badges) ? reportCard.badges.filter((badge) => typeof badge === 'string') : [],
    ratings: reportCard.ratings && typeof reportCard.ratings === 'object' ? reportCard.ratings : {},
    quartersCount: ratingColumns.length,
    headerItems: buildHeaderItems(reportCard),
    blocks,
    ratingColumns,
    valuesGrid: buildValuesGrid(reportCard, ratingColumns),
    attendanceRows: buildAttendanceRows(reportCard, ratingColumns),
    hasRatings: hasRatingValues(reportCard),
  }
}

export function buildSectionReportCards(response) {
  if (!Array.isArray(response?.report_cards)) return []
  return response.report_cards.map(buildReportCard)
}
