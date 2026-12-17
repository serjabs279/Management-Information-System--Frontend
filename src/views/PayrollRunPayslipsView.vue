<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useToast } from 'vue-toastification'
import { ArrowLeft, Printer } from '@lucide/vue'
import PayslipSheet from '@/components/PayslipSheet.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { fetchPayrollRun } from '@/services/payrollRunService.js'
import { PAYROLL_RUN_DETAIL_ROUTE_NAME } from '@/routeNames.js'
import { buildStatementSchoolName } from '@/utils/assessmentDisplay.js'
import { REPORT_CARD_BREAK_CLASS } from '@/utils/gradingPrint.js'

const LOAD_FAILED_MESSAGE = 'Could not load the payroll run.'
const NOT_FOUND_TEXT = 'This employee is not in the payroll run.'
const BACK_LABEL = 'Back to payroll run'
const PRINT_LABEL = 'Print / Save as PDF'
const LINK_CLASS =
  'inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:underline focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const route = useRoute()
const toast = useToast()

const run = ref(null)
const isLoading = ref(false)
const loadErrorText = ref('')
let loadRequestId = 0

const runId = computed(() => Number(route.params.runId))
const selectedEmployeeId = computed(() => {
  const employeeText = String(route.query.employee ?? '').trim()
  return /^\d+$/.test(employeeText) ? Number(employeeText) : null
})
const schoolName = buildStatementSchoolName(import.meta.env.VITE_SCHOOL_NAME)
const runItems = computed(() => (Array.isArray(run.value?.items) ? run.value.items : []))
const payslipItems = computed(() => {
  if (selectedEmployeeId.value === null) return runItems.value
  return runItems.value.filter((item) => Number(item.id) === selectedEmployeeId.value)
})
const isEmployeeNotFound = computed(
  () => Boolean(run.value) && selectedEmployeeId.value !== null && payslipItems.value.length === 0,
)
const pageSubtitle = computed(() => {
  const singleItem = selectedEmployeeId.value !== null ? payslipItems.value[0] : null
  if (singleItem) return `Payslip · ${singleItem.employee_name}`
  return `Payslips · ${runItems.value.length} ${runItems.value.length === 1 ? 'employee' : 'employees'}`
})

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadRun() {
  const requestId = ++loadRequestId
  isLoading.value = true
  loadErrorText.value = ''
  try {
    const response = await fetchPayrollRun(runId.value)
    if (requestId !== loadRequestId) return
    run.value = response?.payroll_run ?? null
  } catch (error) {
    if (requestId !== loadRequestId) return
    run.value = null
    loadErrorText.value = error.response?.data?.message ?? LOAD_FAILED_MESSAGE
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === loadRequestId) isLoading.value = false
  }
}

function getSheetClass(itemIndex) {
  const isLastSheet = itemIndex === payslipItems.value.length - 1
  return ['print-page-statement', isLastSheet ? '' : REPORT_CARD_BREAK_CLASS]
}

function printPayslips() {
  window.print()
}

watch(runId, loadRun, { immediate: true })
</script>

<template>
  <div class="space-y-4">
    <div class="flex flex-wrap items-center justify-between gap-3 print:hidden">
      <div class="space-y-1">
        <RouterLink :to="{ name: PAYROLL_RUN_DETAIL_ROUTE_NAME, params: { runId } }" :class="LINK_CLASS">
          <ArrowLeft :size="16" aria-hidden="true" />
          {{ BACK_LABEL }}
        </RouterLink>
        <h2 v-if="run" class="text-lg font-bold text-ink">{{ pageSubtitle }}</h2>
      </div>
      <button type="button" :class="PRIMARY_BUTTON_CLASS" :disabled="payslipItems.length === 0" @click="printPayslips">
        <Printer :size="16" aria-hidden="true" />
        {{ PRINT_LABEL }}
      </button>
    </div>

    <section v-if="loadErrorText && !run" class="rounded-lg border border-line bg-surface px-4 py-6 text-sm text-ink-muted">
      {{ loadErrorText }}
    </section>

    <section v-else-if="isLoading && !run" class="rounded-lg border border-line bg-surface px-4 py-6 text-sm text-ink-muted">
      Loading payslips…
    </section>

    <section v-else-if="isEmployeeNotFound" class="rounded-lg border border-line bg-surface px-4 py-6 text-sm text-ink-muted">
      {{ NOT_FOUND_TEXT }}
    </section>

    <template v-else-if="run">
      <div v-for="(item, itemIndex) in payslipItems" :key="item.id" :class="getSheetClass(itemIndex)">
        <PayslipSheet :payslip-item="item" :run="run" :school-name="schoolName" />
      </div>
    </template>
  </div>
</template>
