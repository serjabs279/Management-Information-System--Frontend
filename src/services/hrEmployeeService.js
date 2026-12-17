import http from '@/services/http.js'

const HR_EMPLOYEES_PATH = '/hr/employees'
const LINKABLE_USERS_PATH = '/hr/linkable-users'
const USER_SEGMENT = '/user'
const SEPARATE_SEGMENT = '/separate'
const PAY_DETAILS_SEGMENT = '/pay-details'
const REVEAL_SEGMENT = '/reveal'
const AUDIT_LOGS_SEGMENT = '/audit-logs'
const INVALID_EMPLOYEE_ID_MESSAGE = 'A valid employee id is required.'
const FIRST_PAGE = 1
const SECOND_PAGE = 2

function assertEmployeeId(employeeId) {
  if (Number.isInteger(employeeId) && employeeId > 0) return
  throw new Error(INVALID_EMPLOYEE_ID_MESSAGE)
}

function buildEmployeePath(employeeId) {
  assertEmployeeId(employeeId)
  return `${HR_EMPLOYEES_PATH}/${employeeId}`
}

export async function fetchHrEmployees(employeeListParams) {
  const response = await http.get(HR_EMPLOYEES_PATH, { params: employeeListParams })
  return response.data
}

export async function fetchAllHrEmployees(employeeListParams) {
  const firstPageResponse = await fetchHrEmployees({ ...employeeListParams, page: FIRST_PAGE })
  const lastPage = firstPageResponse?.meta?.last_page
  const laterPageNumbers = Number.isInteger(lastPage)
    ? Array.from({ length: Math.max(lastPage - FIRST_PAGE, 0) }, (_unused, index) => index + SECOND_PAGE)
    : []
  const laterPageResponses = await Promise.all(
    laterPageNumbers.map((pageNumber) => fetchHrEmployees({ ...employeeListParams, page: pageNumber })),
  )
  const pageResponses = [firstPageResponse, ...laterPageResponses]
  return { employees: pageResponses.flatMap((employeePage) => employeePage?.employees ?? []) }
}

export async function fetchHrEmployee(employeeId) {
  const response = await http.get(buildEmployeePath(employeeId))
  return response.data
}

export async function createHrEmployee(employeePayload) {
  const response = await http.post(HR_EMPLOYEES_PATH, employeePayload)
  return response.data
}

export async function updateHrEmployee(employeeId, employeePayload) {
  const response = await http.put(buildEmployeePath(employeeId), employeePayload)
  return response.data
}

export async function updateHrEmployeePayDetails(employeeId, payPayload) {
  const response = await http.put(buildEmployeePath(employeeId) + PAY_DETAILS_SEGMENT, payPayload)
  return response.data
}

export async function deleteHrEmployee(employeeId) {
  const response = await http.delete(buildEmployeePath(employeeId))
  return response.data
}

export async function linkEmployeeUser(employeeId, userId) {
  const response = await http.put(buildEmployeePath(employeeId) + USER_SEGMENT, { user_id: userId })
  return response.data
}

export async function unlinkEmployeeUser(employeeId) {
  const response = await http.delete(buildEmployeePath(employeeId) + USER_SEGMENT)
  return response.data
}

export async function separateHrEmployee(employeeId, separationPayload) {
  const response = await http.put(buildEmployeePath(employeeId) + SEPARATE_SEGMENT, separationPayload)
  return response.data
}

export async function revealEmployeeField(employeeId, fieldKey) {
  const response = await http.post(buildEmployeePath(employeeId) + REVEAL_SEGMENT, { field: fieldKey })
  return response.data
}

export async function fetchLinkableUsers() {
  const response = await http.get(LINKABLE_USERS_PATH)
  return response.data
}

export async function fetchEmployeeAuditLogs(employeeId, auditParams) {
  const response = await http.get(buildEmployeePath(employeeId) + AUDIT_LOGS_SEGMENT, { params: auditParams })
  return response.data
}
