import http from '@/services/http.js'

const HR_EMPLOYEES_PATH = '/hr/employees'
const PAYROLL_HOLIDAYS_PATH = '/hr/payroll-holidays'
const INVALID_EMPLOYEE_ID_MESSAGE = 'A valid employee id is required.'
const INVALID_HOLIDAY_ID_MESSAGE = 'A valid holiday id is required.'
const INVALID_DATE_MESSAGE = 'A valid date is required.'
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

function assertPositiveInteger(value, message) {
  if (Number.isInteger(value) && value > 0) return
  throw new Error(message)
}

function assertDate(date) {
  if (typeof date === 'string' && DATE_PATTERN.test(date)) return
  throw new Error(INVALID_DATE_MESSAGE)
}

function employeePath(employeeId, segment) {
  assertPositiveInteger(employeeId, INVALID_EMPLOYEE_ID_MESSAGE)
  return `${HR_EMPLOYEES_PATH}/${employeeId}/${segment}`
}

export async function fetchEmployeePayrollSettings(employeeId) {
  const response = await http.get(employeePath(employeeId, 'payroll-settings'))
  return response.data
}

export async function updateEmployeePayrollSettings(employeeId, settingsPayload) {
  const response = await http.put(employeePath(employeeId, 'payroll-settings'), settingsPayload)
  return response.data
}

export async function fetchPayrollAttendanceMonth(employeeId, month) {
  const response = await http.get(employeePath(employeeId, 'payroll-attendance'), { params: { month } })
  return response.data
}

export async function savePayrollAttendanceDay(employeeId, date, dayPayload) {
  assertDate(date)
  const response = await http.put(employeePath(employeeId, `payroll-attendance/${date}`), dayPayload)
  return response.data
}

export async function importPayrollAttendanceCsv(employeeId, file) {
  const formData = new FormData()
  formData.append('file', file)
  const response = await http.post(employeePath(employeeId, 'payroll-attendance/import'), formData)
  return response.data
}

export async function deletePayrollAttendanceDay(employeeId, date) {
  assertDate(date)
  const response = await http.delete(employeePath(employeeId, `payroll-attendance/${date}`))
  return response.data
}

export async function fetchEmployeeRfid(employeeId) {
  const response = await http.get(employeePath(employeeId, 'rfid'))
  return response.data
}

export async function assignEmployeeRfid(employeeId, rfid) {
  const response = await http.put(employeePath(employeeId, 'rfid'), { rfid })
  return response.data
}

export async function clearEmployeeRfid(employeeId) {
  const response = await http.delete(employeePath(employeeId, 'rfid'))
  return response.data
}

export async function fetchPayrollHolidays(holidayParams) {
  const response = await http.get(PAYROLL_HOLIDAYS_PATH, { params: holidayParams })
  return response.data
}

export async function createPayrollHoliday(holidayPayload) {
  const response = await http.post(PAYROLL_HOLIDAYS_PATH, holidayPayload)
  return response.data
}

export async function updatePayrollHoliday(holidayId, holidayPayload) {
  assertPositiveInteger(holidayId, INVALID_HOLIDAY_ID_MESSAGE)
  const response = await http.put(`${PAYROLL_HOLIDAYS_PATH}/${holidayId}`, holidayPayload)
  return response.data
}

export async function deletePayrollHoliday(holidayId) {
  assertPositiveInteger(holidayId, INVALID_HOLIDAY_ID_MESSAGE)
  const response = await http.delete(`${PAYROLL_HOLIDAYS_PATH}/${holidayId}`)
  return response.data
}
