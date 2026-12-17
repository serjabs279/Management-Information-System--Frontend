import { formatPayDate, formatPeriodRange, getFrequencyLabel } from '@/utils/payPeriodDisplay.js'

function freezeEntries(entries) {
  return Object.freeze(entries.map((entry) => Object.freeze(entry)))
}

export const PAYROLL_RUN_COLUMNS = freezeEntries([
  { key: 'reference', label: 'Reference' },
  { key: 'period', label: 'Pay period' },
  { key: 'pay_date', label: 'Pay date' },
  { key: 'status', label: 'Status' },
  { key: 'employees', label: 'Employees' },
  { key: 'total_gross', label: 'Gross pay' },
  { key: 'total_deductions', label: 'Deductions' },
  { key: 'total_net', label: 'Net pay' },
])

export const PAYROLL_ITEM_COLUMNS = freezeEntries([
  { key: 'employee', label: 'Employee' },
  { key: 'pay_basis', label: 'Pay basis' },
  { key: 'basic_pay', label: 'Basic pay' },
  { key: 'gross_pay', label: 'Gross pay' },
  { key: 'deductions_total', label: 'Deductions' },
  { key: 'net_pay', label: 'Net pay' },
])

const NO_VALUE_LABEL = '—'
const NEUTRAL_CHIP_CLASS = 'bg-neutral-soft text-neutral'
const STATUS_CHIPS = Object.freeze({
  draft: Object.freeze({ label: 'Draft', colorClass: 'bg-warning-soft text-warning' }),
  finalized: Object.freeze({ label: 'Finalized', colorClass: 'bg-success-soft text-success' }),
})
const MAX_LATE_REDUCTION_FACTOR = 1
const MAX_GRACE_MINUTES = 120

const CATEGORY_LABELS = Object.freeze({
  basic: 'Basic pay',
  recurring: 'Recurring',
  loan: 'Loan',
  statutory: 'Statutory',
  attendance: 'Attendance',
})
const PAY_BASIS_LABELS = Object.freeze({
  monthly: 'Monthly',
  daily: 'Daily',
  hourly: 'Hourly',
})
const MAX_NET_PAY_FLOOR = 99999999.99

export function getPayrollRunStatusChip(status) {
  return STATUS_CHIPS[status] ?? { label: NO_VALUE_LABEL, colorClass: NEUTRAL_CHIP_CLASS }
}

export function getCategoryLabel(category) {
  return CATEGORY_LABELS[category] ?? category ?? NO_VALUE_LABEL
}

export function getPayBasisLabel(payBasis) {
  return PAY_BASIS_LABELS[payBasis] ?? payBasis ?? NO_VALUE_LABEL
}

export function formatPayrollAmount(value) {
  if (value === null || value === undefined || value === '') return NO_VALUE_LABEL
  const numeric = Number(value)
  if (!Number.isFinite(numeric)) return NO_VALUE_LABEL
  const absolute = Math.abs(numeric).toFixed(2)
  const [wholePart, decimalPart] = absolute.split('.')
  const groupedWhole = wholePart.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  return `${numeric < 0 ? '-' : ''}₱${groupedWhole}.${decimalPart}`
}

export function buildPayrollRunListParams(filters = {}) {
  const params = {}
  if (filters.year !== undefined && filters.year !== null && String(filters.year).trim() !== '') params.year = String(filters.year).trim()
  if (filters.status !== undefined && filters.status !== null && String(filters.status).trim() !== '') params.status = String(filters.status).trim()
  return params
}

export function buildPayPeriodOptions(payPeriods) {
  if (!Array.isArray(payPeriods)) return []
  return payPeriods
    .filter((period) => period?.status === 'open' && period?.payroll_run?.status !== 'finalized')
    .slice()
    .sort((left, right) => String(left.start_date).localeCompare(String(right.start_date)))
    .map((period) => {
      const scheduleName = period.pay_schedule?.name ?? 'Pay schedule'
      const frequency = getFrequencyLabel(period.pay_schedule?.frequency)
      const draftSuffix = period.payroll_run?.status === 'draft' ? ' · draft exists' : ''
      return {
        value: String(period.id),
        start_date: period.start_date,
        end_date: period.end_date,
        pay_date: period.pay_date,
        label: `${scheduleName} (${frequency}) · ${formatPeriodRange(period)} · paid ${formatPayDate(period.pay_date)}${draftSuffix}`,
      }
    })
}

export function findDefaultPayPeriodValue(options, todayIso = '') {
  if (!Array.isArray(options) || options.length === 0) return ''
  if (todayIso) {
    const current = options.find((option) => option.start_date <= todayIso && todayIso <= option.end_date)
    if (current) return current.value
    const upcoming = options.find((option) => option.start_date >= todayIso)
    if (upcoming) return upcoming.value
  }
  const withoutDraft = options.find((option) => !option.label.endsWith(' · draft exists'))
  return (withoutDraft ?? options[0]).value
}

export function buildSkippedMessage(skipped) {
  if (!Array.isArray(skipped) || skipped.length === 0) return ''
  const reasons = [...new Set(skipped.map((entry) => entry.reason).filter(Boolean))]
  const count = skipped.length
  return `${count} ${count === 1 ? 'employee was' : 'employees were'} skipped. ${reasons.join(' ')}`.trim()
}

export function buildFinalizeMessage(run) {
  return `Finalize ${run?.reference ?? 'this payroll run'}? This locks the run, records loan payments and moves the pay period to In payroll. You cannot edit it after.`
}

export function buildDiscardMessage(run) {
  return `Discard draft ${run?.reference ?? 'payroll run'}? The draft lines are removed and the pay period stays open.`
}

export function splitItemLines(item) {
  const lines = Array.isArray(item?.lines) ? item.lines : []
  return {
    earnings: lines.filter((line) => line.kind === 'earning'),
    deductions: lines.filter((line) => line.kind === 'deduction'),
    employer: lines
      .filter((line) => line.employer_amount !== null && line.employer_amount !== undefined && Number(line.employer_amount) > 0)
      .map((line) => ({ ...line, amount: line.employer_amount })),
  }
}

export function validateNetPayFloor(value) {
  const text = String(value ?? '').trim()
  if (text === '') return 'Enter a net pay floor.'
  if (!/^\d+(\.\d{1,2})?$/.test(text)) return 'Use a number with up to 2 decimals.'
  if (Number(text) > MAX_NET_PAY_FLOOR) return 'The net pay floor is too large.'
  return ''
}

export function validateLateReductionFactor(value) {
  const text = String(value ?? '').trim()
  if (text === '') return 'Enter a late deduction factor.'
  if (!/^\d+(\.\d{1,2})?$/.test(text) || Number(text) > MAX_LATE_REDUCTION_FACTOR) return 'Use 0 to 1, up to 2 decimals.'
  return ''
}

export function validateGraceMinutes(value) {
  const text = String(value ?? '').trim()
  if (text === '') return 'Enter grace minutes.'
  if (!/^\d+$/.test(text) || Number(text) > MAX_GRACE_MINUTES) return `Use a whole number from 0 to ${MAX_GRACE_MINUTES}.`
  return ''
}

// mirrors be PayrollSettings statutory pay modes
export const STATUTORY_PAY_MODE_SPLIT = 'split'
export const STATUTORY_PAY_MODE_OPTIONS = freezeEntries([
  { value: STATUTORY_PAY_MODE_SPLIT, label: 'Split into 2 payments' },
  { value: 'first', label: 'Whole on the first cut-off (15th)' },
  { value: 'second', label: 'Whole on the second cut-off (last day)' },
])

export function buildPayrollSettingsPayload(settingsForm = {}) {
  return {
    net_pay_floor: String(settingsForm.net_pay_floor ?? '').trim(),
    late_reduction_factor: String(settingsForm.late_reduction_factor ?? '0.20').trim(),
    grace_minutes: Number(String(settingsForm.grace_minutes ?? '5').trim()),
    statutory_pay_mode: settingsForm.statutory_pay_mode ?? STATUTORY_PAY_MODE_SPLIT,
  }
}
