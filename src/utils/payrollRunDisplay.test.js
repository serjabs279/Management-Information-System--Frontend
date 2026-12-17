import { describe, it, expect } from 'vitest'
import {
  STATUTORY_PAY_MODE_OPTIONS,
  buildDiscardMessage,
  buildFinalizeMessage,
  buildPayPeriodOptions,
  buildPayrollRunListParams,
  buildPayrollSettingsPayload,
  buildSkippedMessage,
  findDefaultPayPeriodValue,
  formatPayrollAmount,
  getCategoryLabel,
  getPayrollRunStatusChip,
  getPayBasisLabel,
  splitItemLines,
  validateGraceMinutes,
  validateLateReductionFactor,
  validateNetPayFloor,
} from '@/utils/payrollRunDisplay.js'

describe('payroll run display helpers', () => {
  it('formats amounts as peso values and keeps blank values blank', () => {
    expect(formatPayrollAmount('11000.5')).toBe('₱11,000.50')
    expect(formatPayrollAmount('0.00')).toBe('₱0.00')
    expect(formatPayrollAmount('-250.00')).toBe('-₱250.00')
    expect(formatPayrollAmount('1234567.89')).toBe('₱1,234,567.89')
    expect(formatPayrollAmount(null)).toBe('—')
    expect(formatPayrollAmount('abc')).toBe('—')
  })

  it('maps status, category and pay basis labels', () => {
    expect(getPayrollRunStatusChip('draft')).toEqual({ label: 'Draft', colorClass: 'bg-warning-soft text-warning' })
    expect(getPayrollRunStatusChip('finalized')).toEqual({ label: 'Finalized', colorClass: 'bg-success-soft text-success' })
    expect(getPayrollRunStatusChip('other').label).toBe('—')
    expect(getCategoryLabel('statutory')).toBe('Statutory')
    expect(getCategoryLabel('attendance')).toBe('Attendance')
    expect(getPayBasisLabel('daily')).toBe('Daily')
  })

  it('builds list params without empty filters', () => {
    expect(buildPayrollRunListParams({ year: '2027', status: '' })).toEqual({ year: '2027' })
    expect(buildPayrollRunListParams({ status: 'draft' })).toEqual({ status: 'draft' })
    expect(buildPayrollRunListParams({})).toEqual({})
  })

  it('lists only open pay periods without a finalized run, oldest first, and prefers a period without a draft', () => {
    const options = buildPayPeriodOptions([
      { id: 3, status: 'open', start_date: '2027-01-16', end_date: '2027-01-31', pay_date: '2027-01-29', pay_schedule: { name: 'Semi-monthly', frequency: 'semi_monthly' }, payroll_run: { id: 8, status: 'draft' } },
      { id: 1, status: 'open', start_date: '2027-01-01', end_date: '2027-01-15', pay_date: '2027-01-15', pay_schedule: { name: 'Semi-monthly', frequency: 'semi_monthly' }, payroll_run: null },
      { id: 2, status: 'in_payroll', start_date: '2027-02-01', end_date: '2027-02-15', pay_date: '2027-02-15', pay_schedule: { name: 'Semi-monthly', frequency: 'semi_monthly' }, payroll_run: { id: 9, status: 'finalized' } },
      { id: 4, status: 'open', start_date: '2027-02-01', end_date: '2027-02-15', pay_date: '2027-02-15', pay_schedule: { name: 'Semi-monthly', frequency: 'semi_monthly' }, payroll_run: { id: 10, status: 'finalized' } },
    ])
    expect(options.map((option) => option.value)).toEqual(['1', '3'])
    expect(options[0].label).toBe('Semi-monthly (Semi-monthly) · Jan 1, 2027 – Jan 15, 2027 · paid Fri, Jan 15, 2027')
    expect(options[1].label.endsWith(' · draft exists')).toBe(true)
    expect(findDefaultPayPeriodValue(options)).toBe('1')
    expect(findDefaultPayPeriodValue(options, '2027-01-20')).toBe('3')
    expect(findDefaultPayPeriodValue(options, '2026-12-20')).toBe('1')
    expect(findDefaultPayPeriodValue([])).toBe('')
  })

  it('builds skip, finalize and discard messages', () => {
    expect(buildSkippedMessage([])).toBe('')
    expect(buildSkippedMessage([{ reason: 'No pay rate.' }, { reason: 'No pay rate.' }])).toBe('2 employees were skipped. No pay rate.')
    expect(buildSkippedMessage([{ reason: 'No pay rate.' }])).toBe('1 employee was skipped. No pay rate.')
    expect(buildFinalizeMessage({ reference: 'PR-1' })).toContain('Finalize PR-1?')
    expect(buildDiscardMessage({ reference: 'PR-1' })).toContain('Discard draft PR-1?')
  })

  it('splits item lines into earnings, deductions and employer contributions', () => {
    const groups = splitItemLines({
      lines: [
        { id: 1, kind: 'earning', amount: '100.00', employer_amount: null },
        { id: 2, kind: 'deduction', amount: '10.00', employer_amount: '20.00' },
        { id: 3, kind: 'deduction', amount: '5.00', employer_amount: '0.00' },
      ],
    })
    expect(groups.earnings.map((line) => line.id)).toEqual([1])
    expect(groups.deductions.map((line) => line.id)).toEqual([2, 3])
    expect(groups.employer).toEqual([{ id: 2, kind: 'deduction', amount: '20.00', employer_amount: '20.00' }])
  })

  it('validates and builds the net pay floor payload', () => {
    expect(validateNetPayFloor('0')).toBe('')
    expect(validateNetPayFloor('1500.50')).toBe('')
    expect(validateNetPayFloor('')).toBe('Enter a net pay floor.')
    expect(validateNetPayFloor('-1')).toBe('Use a number with up to 2 decimals.')
    expect(validateNetPayFloor('1.005')).toBe('Use a number with up to 2 decimals.')
    expect(validateNetPayFloor('100000000')).toBe('The net pay floor is too large.')
    expect(validateLateReductionFactor('0.2')).toBe('')
    expect(validateLateReductionFactor('1.5')).toContain('0 to 1')
    expect(validateGraceMinutes('5')).toBe('')
    expect(validateGraceMinutes('121')).toContain('0 to 120')
    expect(buildPayrollSettingsPayload({ net_pay_floor: ' 500.00 ', late_reduction_factor: ' 0.2 ', grace_minutes: '10', statutory_pay_mode: 'second' })).toEqual({
      net_pay_floor: '500.00',
      late_reduction_factor: '0.2',
      grace_minutes: 10,
      statutory_pay_mode: 'second',
    })
    expect(buildPayrollSettingsPayload({ net_pay_floor: '0' })).toMatchObject({ grace_minutes: 5, statutory_pay_mode: 'split' })
    expect(STATUTORY_PAY_MODE_OPTIONS.map((option) => option.value)).toEqual(['split', 'first', 'second'])
  })
})
