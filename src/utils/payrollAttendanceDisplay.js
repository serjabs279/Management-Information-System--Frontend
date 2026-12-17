const NO_VALUE_LABEL = '—'
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/
const DECIMAL_PATTERN = /^\d+(\.\d{1,2})?$/
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/
const MAX_BREAK_MINUTES = 480
const MAX_PAID_LEAVE_CREDITS = 365
const MAX_OVERTIME_MINUTES = 1440
const MAX_NOTES_LENGTH = 500
const ONLY_ONE_FLAG_MESSAGE = 'Choose only one of official business, paid leave or unpaid leave.'
const WEEKDAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const STATUS_CHIPS = Object.freeze({
  present: { label: 'Present', colorClass: 'bg-success-soft text-success' },
  official_business: { label: 'Official business', colorClass: 'bg-accent-soft text-accent' },
  paid_leave: { label: 'Paid leave', colorClass: 'bg-accent-soft text-accent' },
  unpaid_leave: { label: 'Unpaid leave', colorClass: 'bg-danger-soft text-danger' },
  holiday: { label: 'Holiday', colorClass: 'bg-warning-soft text-warning' },
  rest_day: { label: 'Rest day', colorClass: 'bg-line/40 text-ink-muted' },
  regular: { label: 'Scheduled', colorClass: 'bg-line/40 text-ink-muted' },
})

export const REST_DAY_OPTIONS = Object.freeze(
  [1, 2, 3, 4, 5, 6, 7].map((value) => ({ value, label: WEEKDAY_LABELS[value - 1] })),
)

export const HOLIDAY_TYPE_OPTIONS = Object.freeze([
  { value: 'regular', label: 'Regular holiday' },
  { value: 'special_non_working', label: 'Special (non-working)' },
])

export const ATTENDANCE_PRESETS = Object.freeze([
  { key: 'regular', label: 'Regular shift' },
  { key: 'official_business', label: 'Official business' },
  { key: 'paid_leave', label: 'Paid leave' },
  { key: 'unpaid_leave', label: 'Unpaid leave' },
])

export const WEEKDAY_HEADERS = Object.freeze(WEEKDAY_LABELS)

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const YEAR_RANGE_BEFORE = 2
const YEAR_RANGE_AFTER = 2
const MIN_YEAR = 1900
const MAX_YEAR = 2200

export const MONTH_OPTIONS = Object.freeze(
  MONTH_NAMES.map((label, index) => ({ value: String(index + 1).padStart(2, '0'), label })),
)

export function buildAttendanceMonth(monthValue, yearValue) {
  const monthText = String(monthValue ?? '')
  const yearNumber = Number(yearValue)
  const isMonthValid = /^\d{2}$/.test(monthText) && Number(monthText) >= 1 && Number(monthText) <= 12
  const isYearValid = Number.isInteger(yearNumber) && yearNumber >= MIN_YEAR && yearNumber <= MAX_YEAR
  if (!isMonthValid || !isYearValid) return ''
  return `${yearNumber}-${monthText}`
}

export function listAttendanceYearOptions(currentYear, selectedYear) {
  const baseYear = Number(currentYear)
  const years = new Set()
  if (Number.isInteger(baseYear) && baseYear >= MIN_YEAR && baseYear <= MAX_YEAR) {
    for (let year = baseYear - YEAR_RANGE_BEFORE; year <= baseYear + YEAR_RANGE_AFTER; year++) years.add(year)
  }
  const pickedYear = Number(selectedYear)
  if (Number.isInteger(pickedYear) && pickedYear >= MIN_YEAR && pickedYear <= MAX_YEAR) years.add(pickedYear)
  return [...years].sort((left, right) => left - right).map((year) => ({ value: String(year), label: String(year) }))
}

export function formatTimeText(time) {
  if (typeof time !== 'string' || time === '') return NO_VALUE_LABEL
  return time.slice(0, 5)
}

export function formatMinutes(minutes) {
  const value = Number(minutes)
  if (!Number.isFinite(value) || value <= 0) return '0m'
  const hours = Math.floor(value / 60)
  const remaining = value % 60
  if (hours === 0) return `${remaining}m`
  if (remaining === 0) return `${hours}h`
  return `${hours}h ${remaining}m`
}

export function formatLongDate(date) {
  if (typeof date !== 'string' || !DATE_PATTERN.test(date)) return NO_VALUE_LABEL
  const dateValue = new Date(`${date}T00:00:00Z`)
  return new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).format(dateValue)
}

export function getAttendanceStatusChip(day) {
  if (!day) return { label: NO_VALUE_LABEL, colorClass: 'bg-line/40 text-ink-muted' }
  if (day.status === 'holiday' && day.holiday_type === 'regular') {
    return { label: 'Regular holiday', colorClass: 'bg-warning-soft text-warning' }
  }
  if (day.status === 'holiday' && day.holiday_type === 'special_non_working') {
    return { label: 'Special holiday', colorClass: 'bg-warning-soft text-warning' }
  }
  return STATUS_CHIPS[day.status] ?? { label: day.status ?? NO_VALUE_LABEL, colorClass: 'bg-line/40 text-ink-muted' }
}

export function getHolidayTypeLabel(type) {
  return HOLIDAY_TYPE_OPTIONS.find((option) => option.value === type)?.label ?? NO_VALUE_LABEL
}

export function getRestDaysLabel(restDays) {
  const normalized = (Array.isArray(restDays) ? restDays : []).map(Number).filter((dayNumber) => dayNumber >= 1 && dayNumber <= 7)
  if (normalized.length === 0) return 'None'
  return [...normalized].sort((a, b) => a - b).map((dayNumber) => WEEKDAY_LABELS[dayNumber - 1]).join(', ')
}

export function buildCalendarCells(month, days) {
  const safeDays = Array.isArray(days) ? days : []
  const monthValue = typeof month === 'string' && /^\d{4}-\d{2}$/.test(month) ? month : null
  let leadingBlanks = 0
  if (monthValue) {
    const firstDay = new Date(`${monthValue}-01T00:00:00Z`).getUTCDay()
    leadingBlanks = (firstDay + 6) % 7
  }
  return [...Array.from({ length: leadingBlanks }, () => null), ...safeDays]
}

export function buildAttendanceFormFromDay(day) {
  return {
    time_in: day?.time_in ?? '',
    time_out: day?.time_out ?? '',
    is_official_business: Boolean(day?.is_official_business),
    is_paid_leave: Boolean(day?.is_paid_leave),
    is_unpaid_leave: Boolean(day?.is_unpaid_leave),
    overtime_minutes: day?.overtime_minutes ? String(day.overtime_minutes) : '',
    notes: day?.notes ?? '',
  }
}

export function applyAttendancePreset(form, presetKey, workSettings) {
  const baseForm = {
    time_in: '',
    time_out: '',
    is_official_business: false,
    is_paid_leave: false,
    is_unpaid_leave: false,
    overtime_minutes: form?.overtime_minutes ?? '',
    notes: form?.notes ?? '',
  }
  if (presetKey === 'regular') {
    return { ...baseForm, time_in: workSettings?.shift_start ?? '08:00', time_out: workSettings?.shift_end ?? '17:00' }
  }
  if (presetKey === 'official_business') return { ...baseForm, is_official_business: true }
  if (presetKey === 'paid_leave') return { ...baseForm, is_paid_leave: true }
  if (presetKey === 'unpaid_leave') return { ...baseForm, is_unpaid_leave: true }
  return { ...baseForm }
}

export function validateAttendanceDayForm(form) {
  const flagCount = Number(Boolean(form?.is_official_business)) + Number(Boolean(form?.is_paid_leave)) + Number(Boolean(form?.is_unpaid_leave))
  if (flagCount > 1) return ONLY_ONE_FLAG_MESSAGE
  if (form?.time_in && !TIME_PATTERN.test(form.time_in)) return 'Use HH:MM for time in.'
  if (form?.time_out && !TIME_PATTERN.test(form.time_out)) return 'Use HH:MM for time out.'
  const overtimeText = String(form?.overtime_minutes ?? '').trim()
  if (overtimeText !== '' && (!/^\d+$/.test(overtimeText) || Number(overtimeText) > MAX_OVERTIME_MINUTES)) {
    return `Overtime must be a whole number of minutes from 0 to ${MAX_OVERTIME_MINUTES}.`
  }
  if (String(form?.notes ?? '').length > MAX_NOTES_LENGTH) return `Notes can have up to ${MAX_NOTES_LENGTH} characters.`
  return ''
}

export function buildAttendancePayload(form) {
  const overtimeText = String(form?.overtime_minutes ?? '').trim()
  return {
    time_in: form?.time_in || null,
    time_out: form?.time_out || null,
    is_official_business: Boolean(form?.is_official_business),
    is_paid_leave: Boolean(form?.is_paid_leave),
    is_unpaid_leave: Boolean(form?.is_unpaid_leave),
    overtime_minutes: overtimeText === '' ? 0 : Number(overtimeText),
    notes: String(form?.notes ?? '').trim() || null,
  }
}

export function validatePayrollSettingsForm(form) {
  if (!TIME_PATTERN.test(String(form?.shift_start ?? ''))) return 'Use HH:MM for shift start.'
  if (!TIME_PATTERN.test(String(form?.shift_end ?? ''))) return 'Use HH:MM for shift end.'
  if (form.shift_start === form.shift_end) return 'Shift end must be different from shift start.'
  const breakText = String(form?.break_minutes ?? '').trim()
  if (!/^\d+$/.test(breakText) || Number(breakText) > MAX_BREAK_MINUTES) return `Break must be a whole number of minutes from 0 to ${MAX_BREAK_MINUTES}.`
  const creditsText = String(form?.paid_leave_credits ?? '').trim()
  if (!DECIMAL_PATTERN.test(creditsText) || Number(creditsText) > MAX_PAID_LEAVE_CREDITS) return `Paid leave credits must be 0 to ${MAX_PAID_LEAVE_CREDITS}.`
  return ''
}

export function buildPayrollSettingsPayload(form) {
  return {
    shift_start: form.shift_start,
    shift_end: form.shift_end,
    break_minutes: Number(form.break_minutes),
    rest_days: [...(form.rest_days ?? [])].map(Number).sort((a, b) => a - b),
    paid_leave_credits: String(form.paid_leave_credits).trim(),
  }
}

export function validateHolidayForm(form) {
  if (!DATE_PATTERN.test(String(form?.date ?? ''))) return 'Pick a holiday date.'
  if (String(form?.name ?? '').trim() === '') return 'Enter the holiday name.'
  if (String(form?.name ?? '').trim().length > 120) return 'Holiday name can have up to 120 characters.'
  if (!HOLIDAY_TYPE_OPTIONS.some((option) => option.value === form?.type)) return 'Pick a holiday type.'
  return ''
}

export function buildHolidayPayload(form) {
  return { date: form.date, name: String(form.name ?? '').trim(), type: form.type }
}

export function buildHolidayFormFromHoliday(holiday) {
  return { date: holiday?.date ?? '', name: holiday?.name ?? '', type: holiday?.type ?? 'regular' }
}
