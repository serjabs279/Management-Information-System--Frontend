<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import { Save, Settings2 } from '@lucide/vue'
import Modal from '@/components/modal/Modal.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { fetchAllHrEmployees } from '@/services/hrEmployeeService.js'
import {
  assignEmployeeRfid,
  clearEmployeeRfid,
  deletePayrollAttendanceDay,
  fetchEmployeeRfid,
  fetchPayrollAttendanceMonth,
  importPayrollAttendanceCsv,
  savePayrollAttendanceDay,
  updateEmployeePayrollSettings,
} from '@/services/payrollAttendanceService.js'
import { getManilaTodayIso } from '@/utils/attendanceDisplay.js'
import {
  ATTENDANCE_PRESETS,
  MONTH_OPTIONS,
  REST_DAY_OPTIONS,
  WEEKDAY_HEADERS,
  applyAttendancePreset,
  buildAttendanceFormFromDay,
  buildAttendanceMonth,
  buildAttendancePayload,
  buildCalendarCells,
  buildPayrollSettingsPayload,
  formatLongDate,
  formatMinutes,
  formatTimeText,
  getAttendanceStatusChip,
  getRestDaysLabel,
  listAttendanceYearOptions,
  validateAttendanceDayForm,
  validatePayrollSettingsForm,
} from '@/utils/payrollAttendanceDisplay.js'

const SECTION_TITLE = 'Employee attendance'
const SECTION_HINT = 'RFID scans fill time in and time out. Click a day to correct a punch, add approved overtime, or mark OB, paid leave, or unpaid leave.'
const EMPLOYEE_LABEL = 'Employee'
const MONTH_LABEL = 'Month'
const YEAR_LABEL = 'Year'
const SETTINGS_LABEL = 'Work settings'
const IMPORT_LABEL = 'Import CSV'
const RFID_TITLE = 'RFID card'
const RFID_HINT = 'Employees use the same scanner as students. One card cannot belong to both.'
const RFID_ASSIGN_LABEL = 'Assign card'
const RFID_CLEAR_LABEL = 'Clear'
const RFID_EMPTY_TEXT = 'No card assigned'
const DAY_MODAL_TITLE_SUFFIX = 'attendance'
const SAVE_LABEL = 'Save day'
const CLEAR_DAY_LABEL = 'Clear day'
const SETTINGS_SAVE_LABEL = 'Save settings'
const EMPTY_EMPLOYEE_TEXT = 'No active employees found.'
const EMPTY_MONTH_TEXT = 'No attendance data for this month.'
const SUMMARY_ITEMS = [
  { key: 'present_days', label: 'Present days' },
  { key: 'official_business_days', label: 'OB days' },
  { key: 'paid_leave_days', label: 'Paid leave' },
  { key: 'unpaid_leave_days', label: 'Unpaid leave' },
  { key: 'late_minutes', label: 'Late', isDuration: true },
  { key: 'undertime_minutes', label: 'Undertime', isDuration: true },
  { key: 'overtime_minutes', label: 'Approved OT', isDuration: true },
  { key: 'night_minutes', label: 'Night diff', isDuration: true },
]
const LOAD_FAILED_MESSAGE = 'Could not load employee attendance.'
const LOAD_EMPLOYEES_FAILED_MESSAGE = 'Could not load employees.'
const SAVE_DAY_FAILED_MESSAGE = 'Could not save attendance.'
const CLEAR_DAY_FAILED_MESSAGE = 'Could not clear attendance.'
const SAVE_DAY_SUCCESS_MESSAGE = 'Attendance saved.'
const CLEAR_DAY_SUCCESS_MESSAGE = 'Attendance cleared.'
const SETTINGS_SAVE_FAILED_MESSAGE = 'Could not save work settings.'
const SETTINGS_SAVE_SUCCESS_MESSAGE = 'Work settings saved.'
const RFID_SAVE_FAILED_MESSAGE = 'Could not assign the card.'
const RFID_SAVE_SUCCESS_MESSAGE = 'RFID card assigned.'
const RFID_CLEAR_FAILED_MESSAGE = 'Could not clear the card.'
const RFID_CLEAR_SUCCESS_MESSAGE = 'RFID card cleared.'
const RFID_REQUIRED_MESSAGE = 'Enter or scan a card UID.'
const IMPORT_FAILED_MESSAGE = 'Could not import the CSV file.'
const IMPORT_EMPTY_MESSAGE = 'Pick a CSV file with a date column.'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const INPUT_CLASS =
  'rounded-md border border-line bg-surface px-3 py-1.5 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus'
const CHIP_CLASS = 'rounded-full px-2.5 py-0.5 text-xs font-bold'

const toast = useToast()
const employees = ref([])
const selectedEmployeeId = ref('')
const todayIso = getManilaTodayIso(new Date())
const selectedMonthNumber = ref(todayIso.slice(5, 7))
const selectedYear = ref(todayIso.slice(0, 4))
const attendance = ref(null)
const rfid = ref(null)
const rfidInput = ref('')
const isLoadingEmployees = ref(false)
const isLoadingMonth = ref(false)
const isSavingRfid = ref(false)
const isImporting = ref(false)
const csvInput = ref(null)
const isSavingSettings = ref(false)
const isSavingDay = ref(false)
const isClearingDay = ref(false)
const isDayModalOpen = ref(false)
const isSettingsModalOpen = ref(false)
const selectedDay = ref(null)
const dayForm = ref(buildAttendanceFormFromDay(null))
const dayErrorText = ref('')
const settingsForm = ref({ shift_start: '08:00', shift_end: '17:00', break_minutes: '60', rest_days: [6, 7], paid_leave_credits: '15' })
const settingsErrorText = ref('')
let monthRequestId = 0

const selectedMonth = computed(() => buildAttendanceMonth(selectedMonthNumber.value, selectedYear.value))
const yearOptions = computed(() => listAttendanceYearOptions(todayIso.slice(0, 4), selectedYear.value))
const employeeOptions = computed(() => employees.value.filter((employee) => employee.employment_status !== 'separated'))
const calendarCells = computed(() => buildCalendarCells(selectedMonth.value, attendance.value?.days ?? []))
const workSettings = computed(() => attendance.value?.work_settings ?? null)
const summary = computed(() => attendance.value?.summary ?? null)
const dayModalTitle = computed(() => (selectedDay.value ? `${formatLongDate(selectedDay.value.date)} ${DAY_MODAL_TITLE_SUFFIX}` : DAY_MODAL_TITLE_SUFFIX))
const canClearDay = computed(() => {
  const day = selectedDay.value
  if (!day) return false
  return Boolean(day.time_in || day.time_out || day.is_official_business || day.is_paid_leave || day.is_unpaid_leave || day.overtime_minutes > 0 || day.notes)
})

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

function employeeLabel(employee) {
  return [employee?.employee_no, employee?.first_name, employee?.last_name].filter(Boolean).join(' — ')
}

async function loadEmployees() {
  isLoadingEmployees.value = true
  try {
    const response = await fetchAllHrEmployees()
    employees.value = response?.employees ?? []
    if (!employeeOptions.value.some((employee) => String(employee.id) === String(selectedEmployeeId.value))) {
      selectedEmployeeId.value = employeeOptions.value.length > 0 ? String(employeeOptions.value[0].id) : ''
    }
  } catch (error) {
    toastRequestError(error, LOAD_EMPLOYEES_FAILED_MESSAGE)
  } finally {
    isLoadingEmployees.value = false
  }
}

async function loadMonth() {
  if (!selectedEmployeeId.value || !selectedMonth.value) {
    attendance.value = null
    rfid.value = null
    return
  }
  const requestId = ++monthRequestId
  isLoadingMonth.value = true
  try {
    const employeeId = Number(selectedEmployeeId.value)
    const [monthResponse, rfidResponse] = await Promise.all([
      fetchPayrollAttendanceMonth(employeeId, selectedMonth.value),
      fetchEmployeeRfid(employeeId),
    ])
    if (requestId !== monthRequestId) return
    attendance.value = monthResponse?.attendance ?? null
    rfid.value = rfidResponse?.rfid ?? null
  } catch (error) {
    if (requestId !== monthRequestId) return
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === monthRequestId) isLoadingMonth.value = false
  }
}

function openDay(day) {
  selectedDay.value = day
  dayForm.value = buildAttendanceFormFromDay(day)
  dayErrorText.value = ''
  isDayModalOpen.value = true
}

function closeDay() {
  if (isSavingDay.value || isClearingDay.value) return
  isDayModalOpen.value = false
  selectedDay.value = null
}

function usePreset(presetKey) {
  dayForm.value = applyAttendancePreset(dayForm.value, presetKey, workSettings.value)
}

async function saveDay() {
  if (isSavingDay.value || !selectedDay.value) return
  const errorMessage = validateAttendanceDayForm(dayForm.value)
  if (errorMessage) {
    dayErrorText.value = errorMessage
    return
  }
  isSavingDay.value = true
  dayErrorText.value = ''
  try {
    await savePayrollAttendanceDay(Number(selectedEmployeeId.value), selectedDay.value.date, buildAttendancePayload(dayForm.value))
    toast.success(SAVE_DAY_SUCCESS_MESSAGE)
    isDayModalOpen.value = false
    selectedDay.value = null
    await loadMonth()
  } catch (error) {
    const errors = error.response?.data?.errors ?? {}
    dayErrorText.value = errors.flags?.[0] ?? errors.time_in?.[0] ?? errors.time_out?.[0] ?? errors.overtime_minutes?.[0] ?? errors.notes?.[0] ?? error.response?.data?.message ?? SAVE_DAY_FAILED_MESSAGE
  } finally {
    isSavingDay.value = false
  }
}

async function clearDay() {
  if (isClearingDay.value || !selectedDay.value) return
  isClearingDay.value = true
  dayErrorText.value = ''
  try {
    await deletePayrollAttendanceDay(Number(selectedEmployeeId.value), selectedDay.value.date)
    toast.success(CLEAR_DAY_SUCCESS_MESSAGE)
    isDayModalOpen.value = false
    selectedDay.value = null
    await loadMonth()
  } catch (error) {
    toastRequestError(error, CLEAR_DAY_FAILED_MESSAGE)
  } finally {
    isClearingDay.value = false
  }
}

function openSettings() {
  const settings = workSettings.value ?? {}
  settingsForm.value = {
    shift_start: settings.shift_start ?? '08:00',
    shift_end: settings.shift_end ?? '17:00',
    break_minutes: String(settings.break_minutes ?? 60),
    rest_days: [...(settings.rest_days ?? [6, 7])],
    paid_leave_credits: String(settings.paid_leave_credits ?? '15'),
  }
  settingsErrorText.value = ''
  isSettingsModalOpen.value = true
}

function closeSettings() {
  if (isSavingSettings.value) return
  isSettingsModalOpen.value = false
}

async function saveSettings() {
  if (isSavingSettings.value) return
  const errorMessage = validatePayrollSettingsForm(settingsForm.value)
  if (errorMessage) {
    settingsErrorText.value = errorMessage
    return
  }
  isSavingSettings.value = true
  settingsErrorText.value = ''
  try {
    await updateEmployeePayrollSettings(Number(selectedEmployeeId.value), buildPayrollSettingsPayload(settingsForm.value))
    toast.success(SETTINGS_SAVE_SUCCESS_MESSAGE)
    isSettingsModalOpen.value = false
    await loadMonth()
  } catch (error) {
    const errors = error.response?.data?.errors ?? {}
    settingsErrorText.value = errors.shift_end?.[0] ?? errors.shift_start?.[0] ?? errors.break_minutes?.[0] ?? errors.rest_days?.[0] ?? errors.paid_leave_credits?.[0] ?? error.response?.data?.message ?? SETTINGS_SAVE_FAILED_MESSAGE
  } finally {
    isSavingSettings.value = false
  }
}

async function saveRfid() {
  if (isSavingRfid.value) return
  const cardUid = rfidInput.value.trim()
  if (cardUid === '') {
    toast.error(RFID_REQUIRED_MESSAGE)
    return
  }
  isSavingRfid.value = true
  try {
    const response = await assignEmployeeRfid(Number(selectedEmployeeId.value), cardUid)
    rfid.value = response?.rfid ?? null
    rfidInput.value = ''
    toast.success(RFID_SAVE_SUCCESS_MESSAGE)
  } catch (error) {
    toast.error(error.response?.data?.errors?.rfid?.[0] ?? error.response?.data?.message ?? RFID_SAVE_FAILED_MESSAGE)
  } finally {
    isSavingRfid.value = false
  }
}

function chooseCsvFile() {
  if (isImporting.value) return
  csvInput.value?.click()
}

async function handleCsvFile(event) {
  const file = event.target?.files?.[0]
  event.target.value = ''
  if (!file) return
  isImporting.value = true
  try {
    const response = await importPayrollAttendanceCsv(Number(selectedEmployeeId.value), file)
    const importedCount = response?.imported ?? 0
    const skippedRows = response?.skipped ?? []
    toast.success(`Imported ${importedCount} ${importedCount === 1 ? 'day' : 'days'}.`)
    if (skippedRows.length > 0) {
      const firstSkip = skippedRows[0]
      toast.error(`${skippedRows.length} ${skippedRows.length === 1 ? 'row was' : 'rows were'} skipped. Row ${firstSkip.row}: ${firstSkip.reason}`)
    }
    await loadMonth()
  } catch (error) {
    const status = error.response?.status
    if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
    toast.error(error.response?.data?.message ?? IMPORT_FAILED_MESSAGE)
  } finally {
    isImporting.value = false
  }
}

async function removeRfid() {
  if (isSavingRfid.value) return
  isSavingRfid.value = true
  try {
    await clearEmployeeRfid(Number(selectedEmployeeId.value))
    rfid.value = null
    toast.success(RFID_CLEAR_SUCCESS_MESSAGE)
  } catch (error) {
    toastRequestError(error, RFID_CLEAR_FAILED_MESSAGE)
  } finally {
    isSavingRfid.value = false
  }
}

watch([selectedEmployeeId, selectedMonth], () => {
  loadMonth()
})

onMounted(async () => {
  await loadEmployees()
  await loadMonth()
})
</script>

<template>
  <div class="space-y-4">
    <section class="rounded-lg border border-line bg-surface">
      <div class="flex flex-wrap items-end justify-between gap-3 border-b border-line px-4 py-3">
        <div>
          <h2 class="text-sm font-bold text-ink">{{ SECTION_TITLE }}</h2>
          <p class="text-sm text-ink-muted">{{ SECTION_HINT }}</p>
        </div>
        <div class="flex flex-wrap items-end gap-2">
          <label class="text-sm font-semibold text-ink">
            {{ EMPLOYEE_LABEL }}
            <select v-model="selectedEmployeeId" :class="[INPUT_CLASS, 'mt-1 block min-w-56']" :disabled="isLoadingEmployees">
              <option v-if="employeeOptions.length === 0" value="">{{ isLoadingEmployees ? 'Loading employees…' : EMPTY_EMPLOYEE_TEXT }}</option>
              <option v-for="employee in employeeOptions" :key="employee.id" :value="String(employee.id)">{{ employeeLabel(employee) }}</option>
            </select>
          </label>
          <label class="text-sm font-semibold text-ink">
            {{ MONTH_LABEL }}
            <select v-model="selectedMonthNumber" :class="[INPUT_CLASS, 'mt-1 block']" :disabled="isLoadingMonth">
              <option v-for="option in MONTH_OPTIONS" :key="option.value" :value="option.value">{{ option.label }}</option>
            </select>
          </label>
          <label class="text-sm font-semibold text-ink">
            {{ YEAR_LABEL }}
            <select v-model="selectedYear" :class="[INPUT_CLASS, 'mt-1 block']" :disabled="isLoadingMonth">
              <option v-for="option in yearOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
            </select>
          </label>
          <input ref="csvInput" type="file" accept=".csv,text/csv" class="hidden" @change="handleCsvFile" />
          <button type="button" :class="[SECONDARY_BUTTON_CLASS, 'text-ink']" :disabled="!selectedEmployeeId || isImporting" @click="chooseCsvFile">
            {{ isImporting ? 'Importing…' : IMPORT_LABEL }}
          </button>
          <button type="button" :class="[SECONDARY_BUTTON_CLASS, 'text-ink']" :disabled="!attendance" @click="openSettings">
            <Settings2 :size="16" aria-hidden="true" />
            {{ SETTINGS_LABEL }}
          </button>
        </div>
      </div>

      <div class="border-b border-line px-4 py-3">
        <div class="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h3 class="text-sm font-bold text-ink">{{ RFID_TITLE }}</h3>
            <p class="text-xs text-ink-muted">{{ RFID_HINT }}</p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <span :class="['font-mono text-xs', rfid ? 'text-ink' : 'text-ink-muted']">{{ rfid || RFID_EMPTY_TEXT }}</span>
            <form class="flex flex-wrap items-center gap-2" @submit.prevent="saveRfid">
              <input
                v-model="rfidInput"
                type="text"
                :placeholder="RFID_ASSIGN_LABEL"
                :class="[INPUT_CLASS, 'w-48 font-mono text-xs']"
                :disabled="!selectedEmployeeId || isSavingRfid"
              />
              <button type="submit" :class="[SECONDARY_BUTTON_CLASS, 'text-ink']" :disabled="!selectedEmployeeId || isSavingRfid">{{ RFID_ASSIGN_LABEL }}</button>
            </form>
            <button
              v-if="rfid"
              type="button"
              :class="[SECONDARY_BUTTON_CLASS, 'text-danger']"
              :disabled="!selectedEmployeeId || isSavingRfid"
              @click="removeRfid"
            >
              {{ RFID_CLEAR_LABEL }}
            </button>
          </div>
        </div>
      </div>

      <div v-if="workSettings" class="flex flex-wrap items-center gap-x-6 gap-y-1 border-b border-line px-4 py-2 text-xs text-ink-muted">
        <span>Shift: <strong class="text-ink">{{ workSettings.shift_start }}–{{ workSettings.shift_end }}</strong></span>
        <span>Break: <strong class="text-ink">{{ workSettings.break_minutes }} min</strong></span>
        <span>Rest days: <strong class="text-ink">{{ getRestDaysLabel(workSettings.rest_days) }}</strong></span>
        <span>Paid leave credits: <strong class="text-ink">{{ workSettings.paid_leave_credits }}</strong></span>
      </div>

      <div v-if="isLoadingMonth" class="px-4 py-6 text-center text-sm text-ink-muted">Loading attendance…</div>
      <template v-else>
        <div v-if="summary" class="grid grid-cols-2 gap-2 border-b border-line px-4 py-3 sm:grid-cols-4 lg:grid-cols-8">
          <div v-for="item in SUMMARY_ITEMS" :key="item.key" class="rounded-md border border-line px-3 py-2">
            <p class="text-xs text-ink-muted">{{ item.label }}</p>
            <p class="text-sm font-bold text-ink">{{ item.isDuration ? formatMinutes(summary[item.key]) : summary[item.key] }}</p>
          </div>
        </div>

        <div v-if="!attendance" class="px-4 py-6 text-center text-sm text-ink-muted">{{ EMPTY_MONTH_TEXT }}</div>
        <div v-else class="px-4 py-3">
          <div class="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-ink-muted">
            <div v-for="weekday in WEEKDAY_HEADERS" :key="weekday" class="py-1">{{ weekday }}</div>
          </div>
          <div class="grid grid-cols-7 gap-1">
            <template v-for="(cell, cellIndex) in calendarCells" :key="cell ? cell.date : `blank-${cellIndex}`">
              <div v-if="!cell" class="min-h-24 rounded-md bg-surface/50"></div>
              <button
                v-else
                type="button"
                class="min-h-24 rounded-md border border-line p-1.5 text-left align-top hover:border-accent hover:bg-accent-soft/40 focus-visible:outline-hidden focus-visible:ring-2 ring-focus"
                @click="openDay(cell)"
              >
                <div class="flex items-start justify-between gap-1">
                  <span class="text-sm font-bold text-ink">{{ Number(cell.date.slice(8, 10)) }}</span>
                  <span v-if="cell.source === 'rfid'" class="rounded bg-accent-soft px-1 text-[10px] font-bold text-accent">RFID</span>
                </div>
                <span :class="[CHIP_CLASS, 'mt-1 inline-block', getAttendanceStatusChip(cell).colorClass]">{{ getAttendanceStatusChip(cell).label }}</span>
                <p v-if="cell.holiday_name" class="mt-1 truncate text-[11px] text-ink-muted">{{ cell.holiday_name }}</p>
                <p v-if="cell.time_in || cell.time_out" class="mt-1 text-[11px] text-ink">{{ formatTimeText(cell.time_in) }}–{{ formatTimeText(cell.time_out) }}</p>
                <div class="mt-1 flex flex-wrap gap-1 text-[10px]">
                  <span v-if="cell.late_minutes > 0" class="rounded bg-warning-soft px-1 text-warning">Late {{ formatMinutes(cell.late_minutes) }}</span>
                  <span v-if="cell.undertime_minutes > 0" class="rounded bg-danger-soft px-1 text-danger">Undertime {{ formatMinutes(cell.undertime_minutes) }}</span>
                  <span v-if="cell.overtime_minutes > 0" class="rounded bg-success-soft px-1 text-success">OT {{ formatMinutes(cell.overtime_minutes) }}</span>
                  <span v-if="cell.night_minutes > 0" class="rounded bg-accent-soft px-1 text-accent">Night {{ formatMinutes(cell.night_minutes) }}</span>
                </div>
              </button>
            </template>
          </div>
        </div>
      </template>
    </section>

    <Modal :is-open="isDayModalOpen" :title="dayModalTitle" size="lg" @close="closeDay">
      <div class="space-y-4">
        <div class="flex flex-wrap gap-2">
          <button v-for="preset in ATTENDANCE_PRESETS" :key="preset.key" type="button" :class="[SECONDARY_BUTTON_CLASS, 'text-ink']" @click="usePreset(preset.key)">
            {{ preset.label }}
          </button>
        </div>
        <div class="grid gap-3 sm:grid-cols-2">
          <label class="text-sm font-semibold text-ink">
            Time in
            <input v-model="dayForm.time_in" type="time" :class="[INPUT_CLASS, 'mt-1 block w-full']" />
          </label>
          <label class="text-sm font-semibold text-ink">
            Time out
            <input v-model="dayForm.time_out" type="time" :class="[INPUT_CLASS, 'mt-1 block w-full']" />
          </label>
          <label class="text-sm font-semibold text-ink">
            Approved overtime (minutes)
            <input v-model="dayForm.overtime_minutes" type="text" inputmode="numeric" :class="[INPUT_CLASS, 'mt-1 block w-full']" />
          </label>
          <div class="space-y-1 text-sm text-ink">
            <label class="flex items-center gap-2">
              <input v-model="dayForm.is_official_business" type="checkbox" />
              Official business
            </label>
            <label class="flex items-center gap-2">
              <input v-model="dayForm.is_paid_leave" type="checkbox" />
              Paid leave
            </label>
            <label class="flex items-center gap-2">
              <input v-model="dayForm.is_unpaid_leave" type="checkbox" />
              Unpaid leave
            </label>
          </div>
        </div>
        <label class="block text-sm font-semibold text-ink">
          Notes
          <textarea v-model="dayForm.notes" rows="2" :class="[INPUT_CLASS, 'mt-1 block w-full']"></textarea>
        </label>
        <p v-if="dayErrorText" class="text-sm font-semibold text-danger" role="alert">{{ dayErrorText }}</p>
      </div>
      <template #footer>
        <button v-if="canClearDay" type="button" :class="[SECONDARY_BUTTON_CLASS, 'text-danger']" :disabled="isClearingDay || isSavingDay" @click="clearDay">
          {{ CLEAR_DAY_LABEL }}
        </button>
        <button type="button" :class="[SECONDARY_BUTTON_CLASS, 'text-ink']" :disabled="isSavingDay || isClearingDay" @click="closeDay">Cancel</button>
        <button type="button" :class="PRIMARY_BUTTON_CLASS" :disabled="isSavingDay || isClearingDay" @click="saveDay">
          <Save :size="16" aria-hidden="true" />
          {{ SAVE_LABEL }}
        </button>
      </template>
    </Modal>

    <Modal :is-open="isSettingsModalOpen" title="Work settings" @close="closeSettings">
      <div class="space-y-3">
        <div class="grid gap-3 sm:grid-cols-2">
          <label class="text-sm font-semibold text-ink">
            Shift start
            <input v-model="settingsForm.shift_start" type="time" :class="[INPUT_CLASS, 'mt-1 block w-full']" />
          </label>
          <label class="text-sm font-semibold text-ink">
            Shift end
            <input v-model="settingsForm.shift_end" type="time" :class="[INPUT_CLASS, 'mt-1 block w-full']" />
          </label>
          <label class="text-sm font-semibold text-ink">
            Break minutes
            <input v-model="settingsForm.break_minutes" type="text" inputmode="numeric" :class="[INPUT_CLASS, 'mt-1 block w-full']" />
          </label>
          <label class="text-sm font-semibold text-ink">
            Paid leave credits
            <input v-model="settingsForm.paid_leave_credits" type="text" inputmode="decimal" :class="[INPUT_CLASS, 'mt-1 block w-full']" />
          </label>
        </div>
        <fieldset class="text-sm">
          <legend class="font-semibold text-ink">Rest days</legend>
          <div class="mt-2 flex flex-wrap gap-3">
            <label v-for="option in REST_DAY_OPTIONS" :key="option.value" class="flex items-center gap-1.5 text-ink">
              <input v-model="settingsForm.rest_days" type="checkbox" :value="option.value" />
              {{ option.label }}
            </label>
          </div>
        </fieldset>
        <p v-if="settingsErrorText" class="text-sm font-semibold text-danger" role="alert">{{ settingsErrorText }}</p>
      </div>
      <template #footer>
        <button type="button" :class="[SECONDARY_BUTTON_CLASS, 'text-ink']" :disabled="isSavingSettings" @click="closeSettings">Cancel</button>
        <button type="button" :class="PRIMARY_BUTTON_CLASS" :disabled="isSavingSettings" @click="saveSettings">
          {{ isSavingSettings ? 'Saving…' : SETTINGS_SAVE_LABEL }}
        </button>
      </template>
    </Modal>
  </div>
</template>
