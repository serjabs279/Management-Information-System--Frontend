<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useToast } from 'vue-toastification'
import { Play } from '@lucide/vue'
import DataTable from '@/components/DataTable.vue'
import ConfirmDialog from '@/components/modal/ConfirmDialog.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import {
  deletePayrollRun,
  fetchPayPeriodOptions,
  fetchPayrollRuns,
  generatePayrollRun,
} from '@/services/payrollRunService.js'
import { PAYROLL_RUN_DETAIL_ROUTE_NAME } from '@/routeNames.js'
import {
  PAYROLL_RUN_COLUMNS,
  buildDiscardMessage,
  buildPayPeriodOptions,
  buildPayrollRunListParams,
  buildSkippedMessage,
  findDefaultPayPeriodValue,
  formatPayrollAmount,
  getPayrollRunStatusChip,
} from '@/utils/payrollRunDisplay.js'
import { getManilaTodayIso } from '@/utils/attendanceDisplay.js'
import { formatPayDate, formatPeriodRange } from '@/utils/payPeriodDisplay.js'

const ROW_KEY = 'id'
const YEAR_SPAN = 1
const SECTION_TITLE = 'Payroll runs'
const PERIOD_LABEL = 'Pay period'
const PREPARE_LABEL = 'Prepare draft run'
const EMPTY_RUNS_TEXT = 'No payroll runs for this year yet.'
const NO_PERIODS_TEXT = 'No open pay periods for this year. Generate periods on Pay schedules first.'
const VIEW_LABEL = 'Open'
const DISCARD_LABEL = 'Discard draft'
const DISCARD_TITLE = 'Discard draft payroll run'
const DISCARD_CONFIRM_LABEL = 'Discard'
const SELECT_PERIOD_MESSAGE = 'Pick a pay period first.'
const HTTP_UNPROCESSABLE_ENTITY = 422
const CHIP_CLASS = 'rounded-full px-2.5 py-0.5 text-xs font-bold'

const LOAD_RUNS_FAILED_MESSAGE = 'Could not load payroll runs.'
const LOAD_PERIODS_FAILED_MESSAGE = 'Could not load pay periods.'
const PREPARE_FAILED_MESSAGE = 'Could not prepare the payroll run.'
const DISCARD_SUCCESS_MESSAGE = 'Draft payroll run discarded.'
const DISCARD_FAILED_MESSAGE = 'Could not discard the draft payroll run.'

const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const INPUT_CLASS =
  'rounded-md border border-line bg-surface px-3 py-1.5 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus'

const router = useRouter()
const toast = useToast()

const runs = ref([])
const payPeriods = ref([])
const selectedPeriodId = ref('')
const selectedYear = ref(String(new Date().getFullYear()))
const isRunsLoading = ref(false)
const isPeriodsLoading = ref(false)
const isGenerating = ref(false)
const prepareErrorText = ref('')
const prepareSkipped = ref([])
const discardingRun = ref(null)
const isDiscarding = ref(false)
let runsRequestId = 0
let periodsRequestId = 0

const yearOptions = computed(() => {
  const baseYear = new Date().getFullYear()
  return [baseYear - YEAR_SPAN, baseYear, baseYear + YEAR_SPAN]
})
const periodOptions = computed(() => buildPayPeriodOptions(payPeriods.value))
const isDiscardConfirmOpen = computed(() => discardingRun.value !== null)
const discardMessage = computed(() => buildDiscardMessage(discardingRun.value))
const emptyText = computed(() => (isRunsLoading.value ? 'Loading payroll runs…' : EMPTY_RUNS_TEXT))

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadRuns() {
  const requestId = ++runsRequestId
  isRunsLoading.value = true
  try {
    const response = await fetchPayrollRuns(buildPayrollRunListParams({ year: selectedYear.value }))
    if (requestId !== runsRequestId) return
    runs.value = response?.payroll_runs ?? []
  } catch (error) {
    if (requestId !== runsRequestId) return
    toastRequestError(error, LOAD_RUNS_FAILED_MESSAGE)
  } finally {
    if (requestId === runsRequestId) isRunsLoading.value = false
  }
}

async function loadPayPeriods() {
  const requestId = ++periodsRequestId
  isPeriodsLoading.value = true
  try {
    const response = await fetchPayPeriodOptions({ year: selectedYear.value })
    if (requestId !== periodsRequestId) return
    payPeriods.value = response?.pay_periods ?? []
    const optionValues = periodOptions.value.map((option) => option.value)
    selectedPeriodId.value = optionValues.includes(selectedPeriodId.value)
      ? selectedPeriodId.value
      : findDefaultPayPeriodValue(periodOptions.value, getManilaTodayIso(new Date()))
  } catch (error) {
    if (requestId !== periodsRequestId) return
    toastRequestError(error, LOAD_PERIODS_FAILED_MESSAGE)
  } finally {
    if (requestId === periodsRequestId) isPeriodsLoading.value = false
  }
}

function changeYear() {
  selectedPeriodId.value = ''
  prepareErrorText.value = ''
  prepareSkipped.value = []
  loadRuns()
  loadPayPeriods()
}

async function prepareRun() {
  if (isGenerating.value) return
  if (!selectedPeriodId.value) {
    toast.error(SELECT_PERIOD_MESSAGE)
    return
  }
  isGenerating.value = true
  prepareErrorText.value = ''
  prepareSkipped.value = []
  try {
    const response = await generatePayrollRun({ pay_period_id: Number(selectedPeriodId.value) })
    const skippedMessage = buildSkippedMessage(response?.skipped)
    toast.success(skippedMessage ? `Draft payroll run prepared. ${skippedMessage}` : 'Draft payroll run prepared.')
    router.push({ name: PAYROLL_RUN_DETAIL_ROUTE_NAME, params: { runId: response.payroll_run.id } })
  } catch (error) {
    const status = error.response?.status
    if (status === HTTP_UNPROCESSABLE_ENTITY) {
      prepareErrorText.value = error.response?.data?.message ?? PREPARE_FAILED_MESSAGE
      prepareSkipped.value = error.response?.data?.skipped ?? []
      toast.error(prepareErrorText.value)
    } else {
      toastRequestError(error, PREPARE_FAILED_MESSAGE)
    }
  } finally {
    isGenerating.value = false
  }
}

function requestDiscard(row) {
  discardingRun.value = row
}

function cancelDiscard() {
  if (isDiscarding.value) return
  discardingRun.value = null
}

async function confirmDiscard() {
  if (isDiscarding.value || !discardingRun.value) return
  isDiscarding.value = true
  try {
    await deletePayrollRun(discardingRun.value.id)
    toast.success(DISCARD_SUCCESS_MESSAGE)
    await Promise.all([loadRuns(), loadPayPeriods()])
  } catch (error) {
    toastRequestError(error, DISCARD_FAILED_MESSAGE)
  } finally {
    isDiscarding.value = false
    discardingRun.value = null
  }
}

function openRun(row) {
  router.push({ name: PAYROLL_RUN_DETAIL_ROUTE_NAME, params: { runId: row.id } })
}

onMounted(() => {
  loadRuns()
  loadPayPeriods()
})
</script>

<template>
  <div class="space-y-4">
    <section class="rounded-lg border border-line bg-surface">
      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
        <div>
          <h2 class="text-sm font-bold text-ink">{{ SECTION_TITLE }}</h2>
          <p class="text-sm text-ink-muted">{{ PERIOD_LABEL }}: pick an open period, then prepare a draft run.</p>
        </div>
        <label class="flex items-center gap-2 text-sm font-semibold text-ink">
          Year
          <select v-model="selectedYear" :class="INPUT_CLASS" @change="changeYear">
            <option v-for="year in yearOptions" :key="year" :value="String(year)">{{ year }}</option>
          </select>
        </label>
      </div>
      <div class="flex flex-wrap items-end gap-2 border-b border-line px-4 py-3">
        <label class="min-w-64 flex-1 text-sm font-semibold text-ink">
          {{ PERIOD_LABEL }}
          <select v-model="selectedPeriodId" :class="[INPUT_CLASS, 'mt-1 w-full']" :disabled="isPeriodsLoading || isGenerating">
            <option v-if="periodOptions.length === 0" value="">{{ isPeriodsLoading ? 'Loading pay periods…' : 'No open pay periods' }}</option>
            <option v-for="option in periodOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
          </select>
        </label>
        <button
          type="button"
          :class="PRIMARY_BUTTON_CLASS"
          :disabled="isGenerating || isPeriodsLoading || periodOptions.length === 0"
          @click="prepareRun"
        >
          <Play :size="16" aria-hidden="true" />
          {{ isGenerating ? 'Preparing…' : PREPARE_LABEL }}
        </button>
      </div>
      <p v-if="!isPeriodsLoading && periodOptions.length === 0" class="border-b border-line px-4 py-3 text-sm text-ink-muted">
        {{ NO_PERIODS_TEXT }}
      </p>
      <div v-if="prepareErrorText" class="border-b border-line px-4 py-3 text-sm" role="alert">
        <p class="font-semibold text-danger">{{ prepareErrorText }}</p>
        <ul v-if="prepareSkipped.length > 0" class="mt-2 space-y-1">
          <li v-for="skipped in prepareSkipped" :key="skipped.employee_id" class="text-ink">
            <span class="font-semibold">{{ skipped.name }}</span>
            <span class="text-ink-muted"> — {{ skipped.reason }}</span>
          </li>
        </ul>
      </div>
      <DataTable :columns="PAYROLL_RUN_COLUMNS" :rows="runs" :row-key="ROW_KEY" :empty-text="emptyText" :is-loading="isRunsLoading">
        <template #cell-reference="{ row }"><span class="whitespace-nowrap font-mono text-xs">{{ row.reference }}</span></template>
        <template #cell-period="{ row }">
          <span class="font-semibold">{{ formatPeriodRange(row.pay_period) }}</span>
          <span class="block text-xs text-ink-muted">{{ row.pay_period.pay_schedule.name }}</span>
        </template>
        <template #cell-pay_date="{ row }">{{ formatPayDate(row.pay_period.pay_date) }}</template>
        <template #cell-status="{ row }">
          <span :class="[CHIP_CLASS, getPayrollRunStatusChip(row.status).colorClass]">{{ getPayrollRunStatusChip(row.status).label }}</span>
        </template>
        <template #cell-employees="{ row }">{{ row.item_count }}</template>
        <template #cell-total_gross="{ row }">{{ formatPayrollAmount(row.total_gross) }}</template>
        <template #cell-total_deductions="{ row }">{{ formatPayrollAmount(row.total_deductions) }}</template>
        <template #cell-total_net="{ row }"><span class="font-semibold">{{ formatPayrollAmount(row.total_net) }}</span></template>
        <template #actions="{ row }">
          <div class="flex justify-end gap-2">
            <button type="button" :class="[SECONDARY_BUTTON_CLASS, 'text-ink']" @click="openRun(row)">{{ VIEW_LABEL }}</button>
            <button
              v-if="row.status === 'draft'"
              type="button"
              :class="[SECONDARY_BUTTON_CLASS, 'text-danger']"
              @click="requestDiscard(row)"
            >
              {{ DISCARD_LABEL }}
            </button>
          </div>
        </template>
      </DataTable>
    </section>

    <ConfirmDialog
      :is-open="isDiscardConfirmOpen"
      :title="DISCARD_TITLE"
      :message="discardMessage"
      :confirm-label="DISCARD_CONFIRM_LABEL"
      is-destructive
      :is-loading="isDiscarding"
      @confirm="confirmDiscard"
      @cancel="cancelDiscard"
    />
  </div>
</template>
