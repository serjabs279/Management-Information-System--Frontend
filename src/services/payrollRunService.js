import http from '@/services/http.js'

const PAYROLL_RUNS_PATH = '/hr/payroll-runs'
const PAYROLL_SETTINGS_PATH = '/hr/payroll-settings'
const PAY_PERIODS_PATH = '/hr/pay-periods'
const FINALIZE_SEGMENT = '/finalize'
const INVALID_RUN_ID_MESSAGE = 'A valid payroll run id is required.'

function assertRunId(runId) {
  if (Number.isInteger(runId) && runId > 0) return
  throw new Error(INVALID_RUN_ID_MESSAGE)
}

export async function fetchPayPeriodOptions(periodParams) {
  const response = await http.get(PAY_PERIODS_PATH, { params: periodParams })
  return response.data
}

export async function fetchPayrollRuns(runListParams) {
  const response = await http.get(PAYROLL_RUNS_PATH, { params: runListParams })
  return response.data
}

export async function generatePayrollRun(generatePayload) {
  const response = await http.post(PAYROLL_RUNS_PATH, generatePayload)
  return response.data
}

export async function fetchPayrollRun(runId) {
  assertRunId(runId)
  const response = await http.get(`${PAYROLL_RUNS_PATH}/${runId}`)
  return response.data
}

export async function deletePayrollRun(runId) {
  assertRunId(runId)
  const response = await http.delete(`${PAYROLL_RUNS_PATH}/${runId}`)
  return response.data
}

export async function finalizePayrollRun(runId) {
  assertRunId(runId)
  const response = await http.post(`${PAYROLL_RUNS_PATH}/${runId}${FINALIZE_SEGMENT}`)
  return response.data
}

export async function fetchPayrollSettings() {
  const response = await http.get(PAYROLL_SETTINGS_PATH)
  return response.data
}

export async function updatePayrollSettings(settingsPayload) {
  const response = await http.put(PAYROLL_SETTINGS_PATH, settingsPayload)
  return response.data
}
