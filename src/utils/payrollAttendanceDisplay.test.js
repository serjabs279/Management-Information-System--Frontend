import { describe, it, expect } from 'vitest'
import {
  MONTH_OPTIONS,
  applyAttendancePreset,
  buildAttendanceFormFromDay,
  buildAttendanceMonth,
  buildAttendancePayload,
  buildCalendarCells,
  buildHolidayPayload,
  buildPayrollSettingsPayload,
  formatLongDate,
  formatMinutes,
  formatTimeText,
  getAttendanceStatusChip,
  getHolidayTypeLabel,
  getRestDaysLabel,
  listAttendanceYearOptions,
  validateAttendanceDayForm,
  validateHolidayForm,
  validatePayrollSettingsForm,
} from '@/utils/payrollAttendanceDisplay.js'

describe('payroll attendance display helpers', () => {
  it('formats times, minutes and dates', () => {
    expect(formatTimeText('08:20:00')).toBe('08:20')
    expect(formatTimeText(null)).toBe('—')
    expect(formatMinutes(0)).toBe('0m')
    expect(formatMinutes(90)).toBe('1h 30m')
    expect(formatMinutes(60)).toBe('1h')
    expect(formatLongDate('2027-01-04')).toBe('Mon, Jan 4, 2027')
  })

  it('maps status chips, holiday types and rest days', () => {
    expect(getAttendanceStatusChip({ status: 'present' }).label).toBe('Present')
    expect(getAttendanceStatusChip({ status: 'holiday', holiday_type: 'regular' }).label).toBe('Regular holiday')
    expect(getAttendanceStatusChip({ status: 'holiday', holiday_type: 'special_non_working' }).label).toBe('Special holiday')
    expect(getHolidayTypeLabel('special_non_working')).toBe('Special (non-working)')
    expect(getRestDaysLabel([7, 6])).toBe('Sat, Sun')
    expect(getRestDaysLabel([])).toBe('None')
  })

  it('lists the months and builds the month value from the month and year picks', () => {
    expect(MONTH_OPTIONS).toHaveLength(12)
    expect(MONTH_OPTIONS[0]).toEqual({ value: '01', label: 'January' })
    expect(MONTH_OPTIONS[11]).toEqual({ value: '12', label: 'December' })
    expect(buildAttendanceMonth('01', '2027')).toBe('2027-01')
    expect(buildAttendanceMonth('13', '2027')).toBe('')
    expect(buildAttendanceMonth('01', 'abc')).toBe('')
  })

  it('lists the years around the current year and keeps the picked year', () => {
    expect(listAttendanceYearOptions(2026, '2026')).toEqual([
      { value: '2024', label: '2024' },
      { value: '2025', label: '2025' },
      { value: '2026', label: '2026' },
      { value: '2027', label: '2027' },
      { value: '2028', label: '2028' },
    ])
    expect(listAttendanceYearOptions(2026, '2020').map((option) => option.value)).toContain('2020')
    expect(listAttendanceYearOptions(2026, '2020')).toHaveLength(6)
  })

  it('pads calendar cells so the month starts on the right weekday', () => {
    const cells = buildCalendarCells('2027-01', [{ date: '2027-01-01' }])
    expect(cells.slice(0, 4)).toEqual([null, null, null, null])
    expect(cells[4]).toEqual({ date: '2027-01-01' })
  })

  it('builds forms, applies presets, validates and builds attendance payloads', () => {
    const day = { time_in: '08:20', time_out: '16:30', overtime_minutes: 60, notes: 'Late', is_paid_leave: false }
    const form = buildAttendanceFormFromDay(day)
    expect(form).toMatchObject({ time_in: '08:20', time_out: '16:30', overtime_minutes: '60', notes: 'Late' })
    expect(applyAttendancePreset(form, 'regular', { shift_start: '22:00', shift_end: '06:00' })).toMatchObject({ time_in: '22:00', time_out: '06:00', is_paid_leave: false })
    expect(applyAttendancePreset(form, 'official_business')).toMatchObject({ time_in: '', is_official_business: true })
    expect(applyAttendancePreset(form, 'paid_leave')).toMatchObject({ time_in: '', is_paid_leave: true })
    expect(validateAttendanceDayForm({ ...form, is_official_business: true, is_paid_leave: true })).toContain('Choose only one')
    expect(validateAttendanceDayForm({ ...form, time_in: '8:20' })).toContain('HH:MM')
    expect(validateAttendanceDayForm({ ...form, overtime_minutes: '1441' })).toContain('Overtime')
    expect(validateAttendanceDayForm(form)).toBe('')
    expect(buildAttendancePayload({ ...form, overtime_minutes: '', notes: '  ' })).toEqual({
      time_in: '08:20',
      time_out: '16:30',
      is_official_business: false,
      is_paid_leave: false,
      is_unpaid_leave: false,
      overtime_minutes: 0,
      notes: null,
    })
  })

  it('validates and builds work settings and holiday payloads', () => {
    const settings = { shift_start: '08:00', shift_end: '17:00', break_minutes: '60', rest_days: [7, 6], paid_leave_credits: '15' }
    expect(validatePayrollSettingsForm(settings)).toBe('')
    expect(validatePayrollSettingsForm({ ...settings, shift_end: '08:00' })).toContain('different')
    expect(validatePayrollSettingsForm({ ...settings, break_minutes: '481' })).toContain('Break')
    expect(buildPayrollSettingsPayload(settings)).toEqual({
      shift_start: '08:00',
      shift_end: '17:00',
      break_minutes: 60,
      rest_days: [6, 7],
      paid_leave_credits: '15',
    })
    expect(validateHolidayForm({ date: '2027-01-01', name: 'New Year', type: 'regular' })).toBe('')
    expect(validateHolidayForm({ date: '', name: '', type: 'regular' })).toContain('date')
    expect(buildHolidayPayload({ date: '2027-01-01', name: '  New Year ', type: 'regular' })).toEqual({
      date: '2027-01-01',
      name: 'New Year',
      type: 'regular',
    })
  })
})
