<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useToast } from 'vue-toastification'
import { ArrowLeft, CheckCircle2, FileText, Printer, RefreshCw, Trash2 } from '@lucide/vue'
import DataTable from '@/components/DataTable.vue'
import Modal from '@/components/modal/Modal.vue'
import ConfirmDialog from '@/components/modal/ConfirmDialog.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import {
  deletePayrollRun,
  fetchPayrollRun,
  finalizePayrollRun,
  generatePayrollRun,
} from '@/services/payrollRunService.js'
import {
  PAYROLL_RUN_DETAIL_ROUTE_NAME,
  PAYROLL_RUN_PAYSLIPS_ROUTE_NAME,
  PAYROLL_RUN_REGISTER_ROUTE_NAME,
  PAYROLL_RUNS_ROUTE_NAME,
} from '@/routeNames.js'
import {
  PAYROLL_ITEM_COLUMNS,
  buildDiscardMessage,
  buildFinalizeMessage,
  buildSkippedMessage,
  formatPayrollAmount,
  getCategoryLabel,
  getPayBasisLabel,
  getPayrollRunStatusChip,
  splitItemLines,
} from '@/utils/payrollRunDisplay.js'
import { formatPayDate, formatPeriodRange } from '@/utils/payPeriodDisplay.js'

const ROW_KEY = 'id'
const HTTP_UNPROCESSABLE_ENTITY = 422
const CHIP_CLASS = 'rounded-full px-2.5 py-0.5 text-xs font-bold'
const CARD_CLASS = 'rounded-lg border border-line bg-surface px-4 py-3'
const CARD_LABEL_CLASS = 'text-xs font-semibold uppercase tracking-wider text-ink-muted'
const CARD_VALUE_CLASS = 'mt-1 text-lg font-bold text-ink'

const LOAD_FAILED_MESSAGE = 'Could not load the payroll run.'

const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const route = useRoute()
const router = useRouter()
const toast = useToast()

const run = ref(null)
const isLoading = ref(false)
const loadErrorText = ref('')
const selectedItem = ref(null)
const isRegenerating = ref(false)
const isDiscarding = ref(false)
const isFinalizing = ref(false)
const isFinalizeConfirmOpen = ref(false)
const isDiscardConfirmOpen = ref(false)
let loadRequestId = 0

const isDraft = computed(() => run.value?.status === 'draft')
const hasRunItems = computed(() => Array.isArray(run.value?.items) && run.value.items.length > 0)
const statusChip = computed(() => getPayrollRunStatusChip(run.value?.status))
const itemLineGroups = computed(() => splitItemLines(selectedItem.value))
const finalizeMessage = computed(() => buildFinalizeMessage(run.value))
const discardMessage = computed(() => buildDiscardMessage(run.value))
const emptyItemsText = computed(() => (isLoading.value ? 'Loading payroll items…' : 'No employees in this run.'))

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadRun() {
  const requestId = ++loadRequestId
  const runId = Number(route.params.runId)
  isLoading.value = true
  loadErrorText.value = ''
  try {
    const response = await fetchPayrollRun(runId)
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

function goBack() {
  router.push({ name: PAYROLL_RUNS_ROUTE_NAME })
}

function viewItem(item) {
  selectedItem.value = item
}

function getPayslipLink(item) {
  return { name: PAYROLL_RUN_PAYSLIPS_ROUTE_NAME, params: { runId: run.value.id }, query: { employee: item.id } }
}

function closeItem() {
  selectedItem.value = null
}

async function regenerateRun() {
  if (isRegenerating.value || !run.value) return
  isRegenerating.value = true
  try {
    const response = await generatePayrollRun({ pay_period_id: run.value.pay_period.id })
    const skippedMessage = buildSkippedMessage(response?.skipped)
    toast.success(skippedMessage ? `Draft payroll run prepared again. ${skippedMessage}` : 'Draft payroll run prepared again.')
    const newRunId = response?.payroll_run?.id
    if (newRunId && newRunId !== Number(route.params.runId)) {
      await router.replace({ name: PAYROLL_RUN_DETAIL_ROUTE_NAME, params: { runId: newRunId } })
    } else {
      await loadRun()
    }
  } catch (error) {
    const status = error.response?.status
    if (status === HTTP_UNPROCESSABLE_ENTITY) {
      toast.error(error.response?.data?.message ?? 'Could not prepare the payroll run again.')
      const skippedMessage = buildSkippedMessage(error.response?.data?.skipped)
      if (skippedMessage) toast.info(skippedMessage)
    } else {
      toastRequestError(error, 'Could not prepare the payroll run again.')
    }
  } finally {
    isRegenerating.value = false
  }
}

function requestDiscard() {
  isDiscardConfirmOpen.value = true
}

function cancelDiscard() {
  if (isDiscarding.value) return
  isDiscardConfirmOpen.value = false
}

async function confirmDiscard() {
  if (isDiscarding.value || !run.value) return
  isDiscarding.value = true
  try {
    await deletePayrollRun(run.value.id)
    toast.success('Draft payroll run discarded.')
    isDiscardConfirmOpen.value = false
    goBack()
  } catch (error) {
    toastRequestError(error, 'Could not discard the draft payroll run.')
  } finally {
    isDiscarding.value = false
  }
}

function requestFinalize() {
  isFinalizeConfirmOpen.value = true
}

function cancelFinalize() {
  if (isFinalizing.value) return
  isFinalizeConfirmOpen.value = false
}

async function confirmFinalize() {
  if (isFinalizing.value || !run.value) return
  isFinalizing.value = true
  try {
    const response = await finalizePayrollRun(run.value.id)
    run.value = response?.payroll_run ?? run.value
    toast.success('Payroll run finalized.')
    isFinalizeConfirmOpen.value = false
  } catch (error) {
    toastRequestError(error, 'Could not finalize the payroll run.')
  } finally {
    isFinalizing.value = false
  }
}

watch(() => route.params.runId, loadRun)
onMounted(loadRun)
</script>

<template>
  <div class="space-y-4">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <button type="button" :class="[SECONDARY_BUTTON_CLASS, 'text-ink']" @click="goBack">
        <ArrowLeft :size="16" aria-hidden="true" />
        Back to payroll runs
      </button>
      <div v-if="run" class="flex flex-wrap gap-2">
        <template v-if="hasRunItems">
          <RouterLink :to="{ name: PAYROLL_RUN_PAYSLIPS_ROUTE_NAME, params: { runId: run.id } }" :class="[SECONDARY_BUTTON_CLASS, 'text-ink no-underline']">
            <Printer :size="16" aria-hidden="true" />
            Print payslips
          </RouterLink>
          <RouterLink :to="{ name: PAYROLL_RUN_REGISTER_ROUTE_NAME, params: { runId: run.id } }" :class="[SECONDARY_BUTTON_CLASS, 'text-ink no-underline']">
            <FileText :size="16" aria-hidden="true" />
            Payroll register
          </RouterLink>
        </template>
        <template v-if="isDraft">
          <button type="button" :class="[SECONDARY_BUTTON_CLASS, 'text-ink']" :disabled="isRegenerating || isFinalizing || isDiscarding" @click="regenerateRun">
            <RefreshCw :size="16" aria-hidden="true" />
            {{ isRegenerating ? 'Preparing…' : 'Regenerate draft' }}
          </button>
          <button type="button" :class="[SECONDARY_BUTTON_CLASS, 'text-danger']" :disabled="isRegenerating || isFinalizing || isDiscarding" @click="requestDiscard">
            <Trash2 :size="16" aria-hidden="true" />
            Discard draft
          </button>
          <button type="button" :class="PRIMARY_BUTTON_CLASS" :disabled="isRegenerating || isFinalizing || isDiscarding" @click="requestFinalize">
            <CheckCircle2 :size="16" aria-hidden="true" />
            {{ isFinalizing ? 'Finalizing…' : 'Finalize run' }}
          </button>
        </template>
      </div>
    </div>

    <section v-if="loadErrorText && !run" class="rounded-lg border border-line bg-surface px-4 py-6 text-sm text-ink-muted">
      {{ loadErrorText }}
    </section>

    <template v-else-if="run">
      <section class="rounded-lg border border-line bg-surface px-4 py-4">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 class="text-lg font-bold text-ink">{{ run.reference }}</h2>
            <p class="text-sm text-ink-muted">
              {{ run.pay_period.pay_schedule.name }} · {{ formatPeriodRange(run.pay_period) }} · Pay date {{ formatPayDate(run.pay_period.pay_date) }}
            </p>
          </div>
          <span :class="[CHIP_CLASS, statusChip.colorClass]">{{ statusChip.label }}</span>
        </div>
        <p v-if="run.finalized_at" class="mt-2 text-sm text-ink-muted">
          Finalized{{ run.finalized_by ? ` by ${run.finalized_by.name}` : '' }} on {{ run.finalized_at }}.
        </p>
        <p v-else class="mt-2 text-sm text-ink-muted">
          Draft run · Prepared{{ run.prepared_by ? ` by ${run.prepared_by.name}` : '' }} · Net pay floor {{ formatPayrollAmount(run.net_pay_floor) }}
        </p>
      </section>

      <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <div :class="CARD_CLASS">
          <p :class="CARD_LABEL_CLASS">Employees</p>
          <p :class="CARD_VALUE_CLASS">{{ run.item_count }}</p>
        </div>
        <div :class="CARD_CLASS">
          <p :class="CARD_LABEL_CLASS">Gross pay</p>
          <p :class="CARD_VALUE_CLASS">{{ formatPayrollAmount(run.total_gross) }}</p>
        </div>
        <div :class="CARD_CLASS">
          <p :class="CARD_LABEL_CLASS">Deductions</p>
          <p :class="CARD_VALUE_CLASS">{{ formatPayrollAmount(run.total_deductions) }}</p>
        </div>
        <div :class="CARD_CLASS">
          <p :class="CARD_LABEL_CLASS">Net pay</p>
          <p :class="CARD_VALUE_CLASS">{{ formatPayrollAmount(run.total_net) }}</p>
        </div>
        <div :class="CARD_CLASS">
          <p :class="CARD_LABEL_CLASS">Employer share</p>
          <p :class="CARD_VALUE_CLASS">{{ formatPayrollAmount(run.total_employer_contributions) }}</p>
        </div>
      </div>

      <section class="rounded-lg border border-line bg-surface">
        <div class="border-b border-line px-4 py-3">
          <h3 class="text-sm font-bold text-ink">Employees</h3>
        </div>
        <DataTable :columns="PAYROLL_ITEM_COLUMNS" :rows="run.items" :row-key="ROW_KEY" :empty-text="emptyItemsText" :is-loading="isLoading">
          <template #cell-employee="{ row }">
            <span class="font-semibold">{{ row.employee_name }}</span>
            <span class="block text-xs text-ink-muted">{{ row.employee_no }}</span>
          </template>
          <template #cell-pay_basis="{ row }">{{ getPayBasisLabel(row.pay_basis) }}</template>
          <template #cell-basic_pay="{ row }">{{ formatPayrollAmount(row.basic_pay) }}</template>
          <template #cell-gross_pay="{ row }">{{ formatPayrollAmount(row.gross_pay) }}</template>
          <template #cell-deductions_total="{ row }">{{ formatPayrollAmount(row.deductions_total) }}</template>
          <template #cell-net_pay="{ row }"><span class="font-semibold">{{ formatPayrollAmount(row.net_pay) }}</span></template>
          <template #actions="{ row }">
            <div class="flex flex-wrap gap-2">
              <button type="button" :class="[SECONDARY_BUTTON_CLASS, 'text-ink']" @click="viewItem(row)">View pay lines</button>
              <RouterLink :to="getPayslipLink(row)" :class="[SECONDARY_BUTTON_CLASS, 'text-ink no-underline']">
                <Printer :size="14" aria-hidden="true" />
                Payslip
              </RouterLink>
            </div>
          </template>
        </DataTable>
      </section>
    </template>

    <section v-else class="rounded-lg border border-line bg-surface px-4 py-6 text-sm text-ink-muted">Loading payroll run…</section>

    <Modal :is-open="selectedItem !== null" :title="selectedItem ? `Pay breakdown – ${selectedItem.employee_name}` : 'Pay breakdown'" size="lg" @close="closeItem">
      <div v-if="selectedItem" class="space-y-4 text-sm">
        <div class="grid gap-2 sm:grid-cols-3">
          <div class="rounded-md border border-line px-3 py-2">
            <p :class="CARD_LABEL_CLASS">Gross pay</p>
            <p class="font-semibold">{{ formatPayrollAmount(selectedItem.gross_pay) }}</p>
          </div>
          <div class="rounded-md border border-line px-3 py-2">
            <p :class="CARD_LABEL_CLASS">Deductions</p>
            <p class="font-semibold">{{ formatPayrollAmount(selectedItem.deductions_total) }}</p>
          </div>
          <div class="rounded-md border border-line px-3 py-2">
            <p :class="CARD_LABEL_CLASS">Net pay</p>
            <p class="font-semibold">{{ formatPayrollAmount(selectedItem.net_pay) }}</p>
          </div>
        </div>

        <div>
          <h3 class="font-bold text-ink">Earnings</h3>
          <table class="mt-1 w-full text-left text-sm">
            <thead>
              <tr class="text-xs uppercase tracking-wider text-ink-muted">
                <th class="py-1">Item</th>
                <th class="py-1">Type</th>
                <th class="py-1 text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="line in itemLineGroups.earnings" :key="line.id" class="border-t border-line">
                <td class="py-1">{{ line.name }}</td>
                <td class="py-1 text-ink-muted">{{ getCategoryLabel(line.category) }}</td>
                <td class="py-1 text-right">{{ formatPayrollAmount(line.amount) }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div>
          <h3 class="font-bold text-ink">Deductions</h3>
          <table class="mt-1 w-full text-left text-sm">
            <thead>
              <tr class="text-xs uppercase tracking-wider text-ink-muted">
                <th class="py-1">Item</th>
                <th class="py-1">Type</th>
                <th class="py-1 text-right">Employee</th>
                <th class="py-1 text-right">Employer</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="line in itemLineGroups.deductions" :key="line.id" class="border-t border-line">
                <td class="py-1">{{ line.name }}</td>
                <td class="py-1 text-ink-muted">{{ getCategoryLabel(line.category) }}</td>
                <td class="py-1 text-right">{{ formatPayrollAmount(line.amount) }}</td>
                <td class="py-1 text-right">{{ line.employer_amount === null ? '—' : formatPayrollAmount(line.employer_amount) }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div v-if="itemLineGroups.employer.length > 0">
          <h3 class="font-bold text-ink">Employer contributions</h3>
          <ul class="mt-1 space-y-1">
            <li v-for="line in itemLineGroups.employer" :key="`employer-${line.id}`" class="flex justify-between border-t border-line py-1">
              <span>{{ line.name }}</span>
              <span>{{ formatPayrollAmount(line.amount) }}</span>
            </li>
          </ul>
        </div>
      </div>
    </Modal>

    <ConfirmDialog
      :is-open="isFinalizeConfirmOpen"
      title="Finalize payroll run"
      :message="finalizeMessage"
      confirm-label="Finalize"
      :is-loading="isFinalizing"
      @confirm="confirmFinalize"
      @cancel="cancelFinalize"
    />

    <ConfirmDialog
      :is-open="isDiscardConfirmOpen"
      title="Discard draft payroll run"
      :message="discardMessage"
      confirm-label="Discard"
      is-destructive
      :is-loading="isDiscarding"
      @confirm="confirmDiscard"
      @cancel="cancelDiscard"
    />
  </div>
</template>
