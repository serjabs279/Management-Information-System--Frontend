import http from '@/services/http.js'

const MY_CLASSES_PATH = '/my-classes'
const ADVISORY_SECTION_PATH = '/my-advisory-section'
const ADVISORY_SECTIONS_PATH = '/my-advisory-sections'
const ADVISORY_GRADE_MATRIX_PATH = '/my-advisory-grade-matrix'
const ADVISORY_RANKINGS_PATH = '/my-advisory-rankings'
const ADVISORY_OVERRIDES_PATH = '/my-advisory-grade-matrix/overrides'
const ADVISORY_SUBJECT_RENAME_PATH = '/my-advisory-subjects/rename'
const ADVISORY_SUBJECT_HIDE_PATH = '/my-advisory-subjects/hide'
const ADVISORY_REPORT_CARD_RATINGS_PATH = '/my-advisory-report-card-ratings'
const CLASSES_PATH = '/classes'
const ROSTER_SEGMENT = '/roster'
const ROSTER_EXPORT_SEGMENT = '/roster-export'
const BLOB_RESPONSE_TYPE = 'blob'
const INVALID_CLASS_ID_MESSAGE = 'A valid class id is required.'

function buildClassRosterPath(classId) {
  if (!Number.isInteger(classId) || classId <= 0) throw new Error(INVALID_CLASS_ID_MESSAGE)
  return `${CLASSES_PATH}/${classId}${ROSTER_SEGMENT}`
}

export async function fetchMyClasses(classListParams) {
  const response = await http.get(MY_CLASSES_PATH, { params: classListParams })
  return response.data
}

export async function fetchAdvisorySection(classListParams) {
  const response = await http.get(ADVISORY_SECTION_PATH, { params: classListParams })
  return response.data
}

export async function fetchAdvisorySections(classListParams) {
  const response = await http.get(ADVISORY_SECTIONS_PATH, { params: classListParams })
  return response.data
}

export async function fetchAdvisoryGradeMatrix(classListParams) {
  const response = await http.get(ADVISORY_GRADE_MATRIX_PATH, { params: classListParams })
  return response.data
}

export async function fetchAdvisoryRankings(classListParams) {
  const response = await http.get(ADVISORY_RANKINGS_PATH, { params: classListParams })
  return response.data
}

export async function saveAdvisoryGradeOverride(payload) {
  const response = await http.post(ADVISORY_OVERRIDES_PATH, payload)
  return response.data
}

export async function renameAdvisorySubject(payload) {
  const response = await http.put(ADVISORY_SUBJECT_RENAME_PATH, payload)
  return response.data
}

export async function hideAdvisorySubject(payload) {
  const response = await http.put(ADVISORY_SUBJECT_HIDE_PATH, payload)
  return response.data
}

export async function saveAdvisoryReportCardRating(payload) {
  const response = await http.put(ADVISORY_REPORT_CARD_RATINGS_PATH, payload)
  return response.data
}

export async function fetchClassRoster(classId) {
  const response = await http.get(buildClassRosterPath(classId))
  return response.data
}

export async function fetchClassRosterExport(classId, exportOptions = {}) {
  if (!Number.isInteger(classId) || classId <= 0) throw new Error(INVALID_CLASS_ID_MESSAGE)
  const response = await http.get(`${CLASSES_PATH}/${classId}${ROSTER_EXPORT_SEGMENT}`, {
    params: {
      format: exportOptions.format === 'text' ? 'text' : 'json',
      include_inactive: exportOptions.includeInactive ? 1 : undefined,
    },
    responseType: BLOB_RESPONSE_TYPE,
  })
  return { blob: response.data, contentDisposition: response.headers?.['content-disposition'] ?? '' }
}
