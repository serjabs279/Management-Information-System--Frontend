import { formatEnrollmentStudentName } from '@/utils/enrollmentDisplay.js'
import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'

const COMPONENTS = Object.freeze(['ww', 'pt', 'qa'])
const COMPONENT_LABELS = Object.freeze({
  ww: 'Written Works',
  pt: 'Performance Tasks',
  qa: 'Quarterly Exam',
})
const PASSING_GRADE = 75
const PASSED_REMARK = 'Passed'
const FAILED_REMARK = 'Failed'
const DIFFICULTY_EASY = 'Easy'
const DIFFICULTY_MODERATE = 'Moderate'
const DIFFICULTY_CHALLENGING = 'Challenging'
const DIFFICULTY_EASY_PERCENT = 85
const DIFFICULTY_MODERATE_PERCENT = 70
const PASSING_PERCENT = 75
const PERCENT = 100
const DECIMAL_PLACES = 2

function listRows(value) {
  return Array.isArray(value) ? value.filter((row) => row !== null && typeof row === 'object') : []
}

function formatSex(gender) {
  const normalized = String(gender ?? '').toLowerCase()
  if (normalized === 'male') return 'M'
  if (normalized === 'female') return 'F'
  return NO_VALUE_LABEL
}

function buildRemark(grade) {
  if (grade === null || grade === undefined || grade === '') return NO_VALUE_LABEL
  const gradeValue = Number(grade)
  if (Number.isNaN(gradeValue)) return NO_VALUE_LABEL
  return gradeValue >= PASSING_GRADE ? PASSED_REMARK : FAILED_REMARK
}

function formatPercent(scoreValue, highestScore) {
  if (!Number.isFinite(scoreValue) || !Number.isFinite(highestScore) || highestScore <= 0) return NO_VALUE_LABEL
  return `${((scoreValue * PERCENT) / highestScore).toFixed(DECIMAL_PLACES)}%`
}

function readScoreNumber(scoreEntry) {
  const scoreText = scoreEntry?.effective_score ?? scoreEntry?.score
  if (scoreText === null || scoreText === undefined || String(scoreText).trim() === '') return null
  const scoreValue = Number(scoreText)
  return Number.isFinite(scoreValue) ? scoreValue : null
}

function findScoreEntry(studentRow, activityId) {
  return listRows(studentRow.scores).find((scoreEntry) => scoreEntry.activity_id === activityId) ?? null
}

export function buildProgressCard(classRecord, studentId) {
  const studentRow = listRows(classRecord?.students).find((student) => student.student_id === studentId)
  if (!studentRow) return null
  const activities = listRows(classRecord?.activities)
  const weights = classRecord?.weights ?? {}

  return {
    studentId: studentRow.student_id,
    name: formatEnrollmentStudentName(studentRow),
    lrn: String(studentRow.lrn ?? NO_VALUE_LABEL),
    sex: formatSex(studentRow.gender),
    status: studentRow.status ?? NO_VALUE_LABEL,
    initialGrade: studentRow.initial_grade ?? NO_VALUE_LABEL,
    quarterlyGrade: studentRow.quarterly_grade ?? NO_VALUE_LABEL,
    remarks: buildRemark(studentRow.quarterly_grade),
    components: COMPONENTS.map((component) => ({
      key: component,
      label: COMPONENT_LABELS[component],
      percentage: studentRow[component]?.percentage ?? NO_VALUE_LABEL,
      weight: weights?.[component] === undefined ? NO_VALUE_LABEL : `${weights[component]}%`,
      weighted: studentRow[component]?.weighted ?? NO_VALUE_LABEL,
      assessments: activities
        .filter((activity) => activity.component === component)
        .map((activity) => {
          const scoreValue = readScoreNumber(findScoreEntry(studentRow, activity.id))
          return {
            key: activity.id,
            title: activity.title,
            highest: activity.highest_possible_score,
            scoreText: scoreValue === null ? NO_VALUE_LABEL : String(scoreValue),
            percentText: scoreValue === null ? NO_VALUE_LABEL : formatPercent(scoreValue, activity.highest_possible_score),
          }
        }),
    })),
  }
}

export function buildDifficultyRows(classRecord) {
  const activities = listRows(classRecord?.activities)
  const students = listRows(classRecord?.students)

  return activities.map((activity) => {
    const scores = students
      .map((studentRow) => readScoreNumber(findScoreEntry(studentRow, activity.id)))
      .filter((scoreValue) => scoreValue !== null)
    const scoredCount = scores.length
    const highest = Number(activity.highest_possible_score) || 0
    const mean = scoredCount === 0 ? null : scores.reduce((sum, value) => sum + value, 0) / scoredCount
    const meanPercent = mean === null || highest <= 0 ? null : (mean * PERCENT) / highest
    const passedCount = scores.filter((value) => value * PERCENT >= highest * PASSING_PERCENT).length

    return {
      key: activity.id,
      categoryLabel: COMPONENT_LABELS[activity.component] ?? NO_VALUE_LABEL,
      title: activity.title,
      highest,
      scoredCount,
      meanText: mean === null ? NO_VALUE_LABEL : mean.toFixed(DECIMAL_PLACES),
      meanPercentText: meanPercent === null ? NO_VALUE_LABEL : `${meanPercent.toFixed(DECIMAL_PLACES)}%`,
      passedCount,
      passRatioText: scoredCount === 0 ? NO_VALUE_LABEL : `${passedCount}/${scoredCount}`,
      difficultyLabel: describeDifficulty(meanPercent),
    }
  })
}

function describeDifficulty(meanPercent) {
  if (meanPercent === null) return NO_VALUE_LABEL
  if (meanPercent >= DIFFICULTY_EASY_PERCENT) return DIFFICULTY_EASY
  if (meanPercent >= DIFFICULTY_MODERATE_PERCENT) return DIFFICULTY_MODERATE
  return DIFFICULTY_CHALLENGING
}

export function buildSummaryRows(classRecord) {
  return listRows(classRecord?.students).map((studentRow, index) => ({
    key: studentRow.student_id,
    number: index + 1,
    name: formatEnrollmentStudentName(studentRow),
    lrn: String(studentRow.lrn ?? NO_VALUE_LABEL),
    sex: formatSex(studentRow.gender),
    wwWeighted: studentRow.ww?.weighted ?? NO_VALUE_LABEL,
    ptWeighted: studentRow.pt?.weighted ?? NO_VALUE_LABEL,
    qaWeighted: studentRow.qa?.weighted ?? NO_VALUE_LABEL,
    initialGrade: studentRow.initial_grade ?? NO_VALUE_LABEL,
    quarterlyGrade: studentRow.quarterly_grade ?? NO_VALUE_LABEL,
    remarks: buildRemark(studentRow.quarterly_grade),
  }))
}

export const SUMMARY_CSV_COLUMNS = Object.freeze([
  { key: 'number', label: 'No.' },
  { key: 'name', label: 'Student name' },
  { key: 'lrn', label: 'LRN' },
  { key: 'sex', label: 'Sex' },
  { key: 'wwWeighted', label: 'WW weighted' },
  { key: 'ptWeighted', label: 'PT weighted' },
  { key: 'qaWeighted', label: 'QE weighted' },
  { key: 'initialGrade', label: 'Initial' },
  { key: 'quarterlyGrade', label: 'Final' },
  { key: 'remarks', label: 'Remarks' },
].map((column) => Object.freeze(column)))
