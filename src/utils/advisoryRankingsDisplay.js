import { formatEnrollmentStudentName } from '@/utils/enrollmentDisplay.js'
import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'
import { STUDENT_GENDER_OPTIONS } from '@/utils/studentForm.js'

export const ALL_GENDERS_KEY = 'all'

function isRecordObject(record) {
  return record !== null && typeof record === 'object'
}

function listItems(list) {
  return Array.isArray(list) ? list.filter(isRecordObject) : []
}

function formatValue(value) {
  return value === null || value === undefined || value === '' ? NO_VALUE_LABEL : String(value)
}

function buildGenderText(gender) {
  const genderOption = STUDENT_GENDER_OPTIONS.find((option) => option.value === gender)
  return genderOption ? genderOption.label : NO_VALUE_LABEL
}

export function listRankingPeriodTabs(rankings) {
  return listItems(rankings?.periods).map((period) => ({ key: period.key, label: period.label }))
}

export function pickDefaultRankingPeriodKey(rankings) {
  return listItems(rankings?.periods)[0]?.key ?? ''
}

export function buildRankingSummary(period) {
  const summary = isRecordObject(period?.summary) ? period.summary : {}
  return [
    { key: 'ranked_count', label: 'Ranked learners', value: formatValue(summary.ranked_count) },
    { key: 'class_average', label: 'Class average', value: formatValue(summary.class_average) },
    { key: 'highest_average', label: 'Highest average', value: formatValue(summary.highest_average) },
    { key: 'lowest_average', label: 'Lowest average', value: formatValue(summary.lowest_average) },
    { key: 'honors_candidates', label: 'Honors candidates', value: formatValue(summary.honors_candidates) },
  ]
}

export function buildRankingRows(period, filters = {}) {
  const searchText = String(filters.searchText ?? '').trim().toLowerCase()
  const genderFilter = filters.gender ?? ALL_GENDERS_KEY

  return listItems(period?.rows)
    .map((row) => ({
      key: row.student_id,
      rank: formatValue(row.rank),
      name: formatEnrollmentStudentName(row),
      lrn: formatValue(row.lrn),
      gender: buildGenderText(row.gender),
      genderValue: row.gender ?? '',
      average: formatValue(row.rounded_average),
      honors: row.honors ?? NO_VALUE_LABEL,
      promotion: row.promotion ?? NO_VALUE_LABEL,
    }))
    .filter((row) => genderFilter === ALL_GENDERS_KEY || row.genderValue === genderFilter)
    .filter((row) => searchText === '' || row.name.toLowerCase().includes(searchText) || row.lrn.toLowerCase().includes(searchText))
}
