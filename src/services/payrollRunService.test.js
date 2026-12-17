import { describe, it, expect, vi, beforeEach } from 'vitest'
import http from '@/services/http.js'
import {
  deletePayrollRun,
  fetchPayPeriodOptions,
  fetchPayrollRun,
  fetchPayrollRuns,
  fetchPayrollSettings,
  finalizePayrollRun,
  generatePayrollRun,
  updatePayrollSettings,
} from '@/services/payrollRunService.js'

vi.mock('@/services/http.js', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}))

const RUN_ID_MESSAGE = 'A valid payroll run id is required.'

beforeEach(() => {
  vi.clearAllMocks()
})

describe('payrollRunService', () => {
  it('lists pay period options with the params as is', async () => {
    http.get.mockResolvedValue({ data: { pay_periods: [] } })
    await expect(fetchPayPeriodOptions({ year: '2027' })).resolves.toEqual({ pay_periods: [] })
    expect(http.get).toHaveBeenCalledWith('/hr/pay-periods', { params: { year: '2027' } })
  })

  it('lists runs with the params as is', async () => {
    http.get.mockResolvedValue({ data: { payroll_runs: [] } })
    await expect(fetchPayrollRuns({ year: '2027', status: 'draft' })).resolves.toEqual({ payroll_runs: [] })
    expect(http.get).toHaveBeenCalledWith('/hr/payroll-runs', { params: { year: '2027', status: 'draft' } })
  })

  it('generates a draft run', async () => {
    http.post.mockResolvedValue({ data: { payroll_run: { id: 3 } } })
    await expect(generatePayrollRun({ pay_period_id: 9 })).resolves.toEqual({ payroll_run: { id: 3 } })
    expect(http.post).toHaveBeenCalledWith('/hr/payroll-runs', { pay_period_id: 9 })
  })

  it('fetches one run and guards bad ids', async () => {
    http.get.mockResolvedValue({ data: { payroll_run: { id: 3 } } })
    await expect(fetchPayrollRun(3)).resolves.toEqual({ payroll_run: { id: 3 } })
    expect(http.get).toHaveBeenCalledWith('/hr/payroll-runs/3')
    for (const badId of [0, -1, '3', null]) {
      await expect(fetchPayrollRun(badId)).rejects.toThrow(RUN_ID_MESSAGE)
    }
  })

  it('discards and finalizes a run with guarded ids', async () => {
    http.delete.mockResolvedValue({ data: '' })
    http.post.mockResolvedValue({ data: { payroll_run: { id: 3, status: 'finalized' } } })
    await deletePayrollRun(3)
    expect(http.delete).toHaveBeenCalledWith('/hr/payroll-runs/3')
    await finalizePayrollRun(3)
    expect(http.post).toHaveBeenCalledWith('/hr/payroll-runs/3/finalize')
    await expect(deletePayrollRun(0)).rejects.toThrow(RUN_ID_MESSAGE)
    await expect(finalizePayrollRun(undefined)).rejects.toThrow(RUN_ID_MESSAGE)
  })

  it('reads and updates payroll settings', async () => {
    http.get.mockResolvedValue({ data: { payroll_settings: { net_pay_floor: '0.00' } } })
    http.put.mockResolvedValue({ data: { payroll_settings: { net_pay_floor: '1000.00' } } })
    await expect(fetchPayrollSettings()).resolves.toEqual({ payroll_settings: { net_pay_floor: '0.00' } })
    expect(http.get).toHaveBeenCalledWith('/hr/payroll-settings')
    await updatePayrollSettings({ net_pay_floor: '1000.00' })
    expect(http.put).toHaveBeenCalledWith('/hr/payroll-settings', { net_pay_floor: '1000.00' })
  })
})
