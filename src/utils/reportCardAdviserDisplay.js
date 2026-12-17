import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'

export const OBSERVED_VALUES = Object.freeze(
  [
    { key: 'responsible', label: 'Responsible' },
    { key: 'obedient', label: 'Obedient' },
    { key: 'compassionate', label: 'Compassionate' },
    { key: 'kind', label: 'Kind' },
    { key: 'service_oriented', label: 'Service-Oriented' },
  ].map((value) => Object.freeze(value)),
)

export const VALUE_RATING_OPTIONS = Object.freeze(
  [
    { value: 'AO', label: 'AO — Always Observed' },
    { value: 'SO', label: 'SO — Sometimes Observed' },
    { value: 'RO', label: 'RO — Rarely Observed' },
    { value: 'NO', label: 'NO — Not Observed' },
  ].map((option) => Object.freeze(option)),
)

export const ATTENDANCE_MONTHS = Object.freeze(
  [
    { month: 'June', schoolDays: 15 },
    { month: 'July', schoolDays: 23 },
    { month: 'August', schoolDays: 22 },
    { month: 'September', schoolDays: 21 },
    { month: 'October', schoolDays: 23 },
    { month: 'November', schoolDays: 20 },
    { month: 'January', schoolDays: 22 },
    { month: 'February', schoolDays: 20 },
    { month: 'March', schoolDays: 21 },
    { month: 'April', schoolDays: 10 },
  ].map((month) => Object.freeze(month)),
)

function isRecordObject(record) {
  return record !== null && typeof record === 'object'
}

function listItems(list) {
  return Array.isArray(list) ? list.filter(isRecordObject) : []
}

export function listRatingQuarters(quarters) {
  return listItems(quarters).map((quarter) => ({
    quarter: quarter.quarter,
    label: quarter.label ?? `Q${quarter.quarter}`,
    isFinalized: Boolean(quarter.is_finalized),
  }))
}

export function buildRatingsDraft(ratings, quarter) {
  const quarterRating = ratings?.[quarter] ?? ratings?.[String(quarter)] ?? null
  const observedValues = {}
  for (const value of OBSERVED_VALUES) {
    observedValues[value.key] = quarterRating?.observed_values?.[value.key] ?? ''
  }
  const attendance = {}
  for (const { month, schoolDays } of ATTENDANCE_MONTHS) {
    const monthRow = quarterRating?.attendance?.[month]
    attendance[month] = {
      school_days: monthRow?.school_days ?? schoolDays,
      days_absent: monthRow?.days_absent ?? 0,
    }
  }
  return { observed_values: observedValues, attendance }
}

export function buildDaysPresentText(schoolDaysText, daysAbsentText) {
  if (String(schoolDaysText ?? '').trim() === '' || String(daysAbsentText ?? '').trim() === '') return NO_VALUE_LABEL
  const schoolDays = Number(schoolDaysText)
  const daysAbsent = Number(daysAbsentText)
  if (!Number.isFinite(schoolDays) || !Number.isFinite(daysAbsent)) return NO_VALUE_LABEL
  if (schoolDays < 0 || daysAbsent < 0) return NO_VALUE_LABEL
  return String(Math.max(0, schoolDays - daysAbsent))
}

export function listStrandOptions(reportCards) {
  const options = []
  for (const card of listItems(reportCards)) {
    if (!card.programCode) continue
    if (options.some((option) => option.value === card.programCode)) continue
    options.push({ value: card.programCode, label: card.programName || card.programCode })
  }
  return options
}

export function filterReportCardsByStrand(reportCards, strandCode) {
  const cards = listItems(reportCards)
  if (!strandCode) return cards
  return cards.filter((card) => card.programCode === strandCode)
}

export function buildUnfinalizedQuartersText(quarters) {
  return listItems(quarters)
    .filter((quarter) => !quarter.is_finalized)
    .map((quarter) => quarter.label ?? `Q${quarter.quarter}`)
    .join(', ')
}
