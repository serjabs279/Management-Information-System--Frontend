import { GRADE_COLUMNS } from '@/utils/classRecordDisplay.js'

const STUDENT_COLUMN = Object.freeze({ key: 'student', label: 'Student' })
const LRN_COLUMN = Object.freeze({ key: 'lrn', label: 'LRN' })
const ACTIVITY_KEY_PREFIX = 'activity-'
const LABEL_SEPARATOR = ' '

function buildActivityColumns(columnGroup) {
  return columnGroup.activities.map((activity) => ({
    key: `${ACTIVITY_KEY_PREFIX}${activity.id}`,
    label: `${columnGroup.component.toUpperCase()}${LABEL_SEPARATOR}${activity.title}`,
  }))
}

function buildSummaryColumns(columnGroup) {
  return columnGroup.summaryColumns.map((summaryColumn) => ({
    key: summaryColumn.key,
    label: `${columnGroup.component.toUpperCase()}${LABEL_SEPARATOR}${summaryColumn.label}`,
  }))
}

export function buildClassRecordCsvColumns(columnGroups) {
  return [
    STUDENT_COLUMN,
    LRN_COLUMN,
    ...columnGroups.flatMap(buildActivityColumns),
    ...columnGroups.flatMap(buildSummaryColumns),
    ...GRADE_COLUMNS.map((gradeColumn) => ({ key: gradeColumn.key, label: gradeColumn.label })),
  ]
}

function buildActivityValues(columnGroups, gradeRow) {
  return Object.fromEntries(
    columnGroups.flatMap((columnGroup) =>
      columnGroup.activities.map((activity) => [
        `${ACTIVITY_KEY_PREFIX}${activity.id}`,
        gradeRow.scoreByActivityId[activity.id] ?? '',
      ]),
    ),
  )
}

function buildCsvRow(columnGroups, gradeRow) {
  return {
    student: gradeRow.name,
    lrn: gradeRow.lrn ?? '',
    ...buildActivityValues(columnGroups, gradeRow),
    ...gradeRow.grades,
  }
}

export function buildClassRecordCsvRows(columnGroups, gradeRows) {
  return gradeRows.map((gradeRow) => buildCsvRow(columnGroups, gradeRow))
}
