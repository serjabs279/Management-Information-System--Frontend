<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useToast } from 'vue-toastification'
import { ArrowLeft, Printer } from '@lucide/vue'
import PayrollRegisterSheet from '@/components/PayrollRegisterSheet.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { fetchPayrollRun } from '@/services/payrollRunService.js'
import { PAYROLL_RUN_DETAIL_ROUTE_NAME } from '@/routeNames.js'
import { buildStatementSchoolName } from '@/utils/assessmentDisplay.js'

const LOAD_FAILED_MESSAGE = 'Could not load the payroll run.'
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
const schoolName = buildStatementSchoolName(import.meta.env.VITE_SCHOOL_NAME)
const runItems = computed(() => (Array.isArray(run.value?.items) ? run.value.items : []))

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

function printRegister() {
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
        <h2 v-if="run" class="text-lg font-bold text-ink">Payroll register · {{ run.reference }}</h2>
      </div>
      <button type="button" :class="PRIMARY_BUTTON_CLASS" :disabled="runItems.length === 0" @click="printRegister">
        <Printer :size="16" aria-hidden="true" />
        {{ PRINT_LABEL }}
      </button>
    </div>

    <section v-if="loadErrorText && !run" class="rounded-lg border border-line bg-surface px-4 py-6 text-sm text-ink-muted">
      {{ loadErrorText }}
    </section>

    <section v-else-if="isLoading && !run" class="rounded-lg border border-line bg-surface px-4 py-6 text-sm text-ink-muted">
      Loading payroll register…
    </section>

    <PayrollRegisterSheet v-else-if="run" :run="run" :school-name="schoolName" />
  </div>
</template>
