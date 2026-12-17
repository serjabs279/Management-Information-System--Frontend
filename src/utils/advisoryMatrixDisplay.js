import { formatEnrollmentStudentName } from '@/utils/enrollmentDisplay.js'
import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'
import { STUDENT_GENDER_OPTIONS } from '@/utils/studentForm.js'

export const FINAL_PERIOD_KEY = 'final'
export const FINAL_PERIOD_LABEL = 'Final Grades'
const QUARTER_KEY_PREFIX = 'q'

function isRecordObject(record) {
  return record !== null && typeof record === 'object'
}

function listItems(list) {
  return Array.isArray(list) ? list.filter(isRecordObject) : []
}

function buildGenderText(gender) {
  const genderOption = STUDENT_GENDER_OPTIONS.find((option) => option.value === gender)
  return genderOption ? genderOption.label : NO_VALUE_LABEL
}

function formatGrade(grade) {
  return grade === null || grade === undefined ? NO_VALUE_LABEL : String(grade)
}

function formatAverage(average) {
  const roundedAverage = average?.rounded_average
  return roundedAverage === null || roundedAverage === undefined ? NO_VALUE_LABEL : String(roundedAverage)
}

function pickSubjectPeriodGrade(subjectGrade, periodKey) {
  if (!isRecordObject(subjectGrade)) return null
  if (periodKey === FINAL_PERIOD_KEY) return subjectGrade.final_grade ?? null
  if (!String(periodKey).startsWith(QUARTER_KEY_PREFIX)) return null
  const quarterNumber = String(periodKey).slice(QUARTER_KEY_PREFIX.length)
  return subjectGrade.quarters?.[quarterNumber] ?? null
}

export function isQuarterPeriodKey(periodKey) {
  return typeof periodKey === 'string' && periodKey.startsWith(QUARTER_KEY_PREFIX)
}

export function getQuarterFromPeriodKey(periodKey) {
  if (!isQuarterPeriodKey(periodKey)) return null
  const quarterNumber = Number(String(periodKey).slice(QUARTER_KEY_PREFIX.length))
  return Number.isInteger(quarterNumber) ? quarterNumber : null
}

export function listQuarterSubjects(gradeMatrix) {
  return listItems(gradeMatrix?.subjects)
    .filter((subject) => !subject.is_composite && subject.curriculum_entry_id !== null && subject.curriculum_entry_id !== undefined)
    .map((subject) => ({
      entryId: subject.curriculum_entry_id,
      code: subject.code,
      name: subject.name,
      originalName: subject.original_name ?? subject.name,
      isRenamed: Boolean(subject.is_renamed),
    }))
}

function subjectKey(subject) {
  return subject?.key ?? subject?.curriculum_entry_id
}

function subjectLabel(subject) {
  if (!isRecordObject(subject)) return NO_VALUE_LABEL
  if (subject.is_composite) return pickSubjectText(subject.name)
  const parts = [subject.code, subject.name].filter((part) => part !== null && part !== undefined && part !== '')
  return parts.join(' · ') || NO_VALUE_LABEL
}

function pickSubjectText(value) {
  return value === null || value === undefined || value === '' ? NO_VALUE_LABEL : String(value)
}

export function isCompositeSubject(subject) {
  return Boolean(subject?.is_composite)
}

export function buildOverrideLogRows(overrideLogs) {
  return listItems(overrideLogs).map((log) => {
    const changes = listItems(log.changes).map((change) => `${formatGrade(change.old)} → ${formatGrade(change.new)}`)
    return {
      id: log.id,
      action: log.action ?? '',
      actor: log.user?.name ?? NO_VALUE_LABEL,
      date: typeof log.created_at === 'string' ? log.created_at.slice(0, 10) : NO_VALUE_LABEL,
      target: log.student ? formatEnrollmentStudentName(log.student) : log.subject ? `${log.subject.code} · ${log.subject.name}` : NO_VALUE_LABEL,
      subject: log.student && log.subject ? `${log.subject.code} · ${log.subject.name}` : '',
      change: changes.length > 0 ? changes.join('; ') : NO_VALUE_LABEL,
      reason: log.reason ?? NO_VALUE_LABEL,
    }
  })
}

export function buildMatrixPeriodTabs(gradeMatrix) {
  return listItems(gradeMatrix?.periods).map((period) => ({ key: period.key, label: period.label }))
}

export function pickDefaultPeriodKey(gradeMatrix) {
  if (!isRecordObject(gradeMatrix)) return FINAL_PERIOD_KEY
  const students = listItems(gradeMatrix.students)
  const hasFinalAverage = students.some((student) => student.averages?.[FINAL_PERIOD_KEY]?.rounded_average != null)
  if (hasFinalAverage) return FINAL_PERIOD_KEY

  const quarterPeriods = listItems(gradeMatrix.periods).filter((period) => period.key !== FINAL_PERIOD_KEY)
  for (let index = quarterPeriods.length - 1; index >= 0; index -= 1) {
    const periodKey = quarterPeriods[index].key
    const hasQuarterAverage = students.some((student) => student.averages?.[periodKey]?.rounded_average != null)
    if (hasQuarterAverage) return periodKey
  }

  return FINAL_PERIOD_KEY
}

export function buildMatrixRows(gradeMatrix, periodKey) {
  const subjects = listItems(gradeMatrix?.subjects)
  return listItems(gradeMatrix?.students).map((student, index) => ({
    key: student.student_id,
    studentId: student.student_id,
    number: index + 1,
    name: formatEnrollmentStudentName(student),
    gender: buildGenderText(student.gender),
            cells: subjects.map((subject) => formatGrade(pickSubjectPeriodGrade(student.subjects?.[subjectKey(subject)], periodKey))),
    average: formatAverage(student.averages?.[periodKey]),
    rank: student.rank === null || student.rank === undefined ? NO_VALUE_LABEL : String(student.rank),
  }))
}

export function buildStudentDetail(gradeMatrix, studentId) {
  const student = listItems(gradeMatrix?.students).find((row) => String(row.student_id) === String(studentId))
  if (!student) return null

  const periods = listItems(gradeMatrix.periods)
  const quarterPeriods = periods.filter((period) => period.key !== FINAL_PERIOD_KEY)
  const finalPeriod = periods.find((period) => period.key === FINAL_PERIOD_KEY)
  const columns = finalPeriod ? [...quarterPeriods, finalPeriod] : quarterPeriods

  return {
    studentId: student.student_id,
    title: formatEnrollmentStudentName(student),
    columns: columns.map((period) => ({ key: period.key, label: period.label })),
    rows: listItems(gradeMatrix.subjects).map((subject) => ({
      key: subjectKey(subject),
      label: subjectLabel(subject),
      values: columns.map((period) =>
        formatGrade(pickSubjectPeriodGrade(student.subjects?.[subjectKey(subject)], period.key)),
      ),
    })),
    averages: columns.map((period) => ({
      key: period.key,
      label: period.label,
      value: formatAverage(student.averages?.[period.key]),
    })),
    rank: student.rank === null || student.rank === undefined ? NO_VALUE_LABEL : String(student.rank),
  }
}
