<script setup>
import { computed } from 'vue'
import {
  buildPayrollRegister,
  formatRegisterAmount,
} from '@/utils/payrollPrintDisplay.js'
import { formatPayrollAmount } from '@/utils/payrollRunDisplay.js'
import { formatPayDate, formatPeriodRange } from '@/utils/payPeriodDisplay.js'

const TITLE = 'Payroll register'
const DRAFT_WATERMARK_TEXT = 'DRAFT'
const HEAD_CELL_CLASS = 'border border-ink px-1.5 py-1 text-left align-bottom text-[10px] font-bold uppercase tracking-wide'
const BODY_CELL_CLASS = 'border border-line px-1.5 py-1 align-top text-[10px]'
const AMOUNT_HEAD_CLASS = 'border border-ink px-1.5 py-1 text-right align-bottom text-[10px] font-bold uppercase tracking-wide'
const AMOUNT_CELL_CLASS = 'border border-line px-1.5 py-1 text-right align-top text-[10px] tabular-nums whitespace-nowrap'
const SIGNATURES = Object.freeze([
  { key: 'prepared', label: 'Prepared by' },
  { key: 'reviewed', label: 'Reviewed by' },
  { key: 'approved', label: 'Approved by' },
])

const props = defineProps({
  run: { type: Object, required: true },
  schoolName: { type: String, required: true },
})

const register = computed(() => buildPayrollRegister(props.run?.items))
const isDraftRun = computed(() => props.run?.status === 'draft')
const hasRegisterRows = computed(() => register.value.rows.length > 0)

function isAmountColumn(column) {
  return column.group === 'amount'
}
</script>

<template>
  <article class="print-page-payroll-register relative overflow-hidden rounded-lg border border-line bg-surface p-4 print:border-0 print:p-0">
    <div v-if="isDraftRun" class="pointer-events-none absolute inset-0 flex items-center justify-center" aria-hidden="true">
      <span class="-rotate-12 select-none text-8xl font-bold text-danger opacity-20">{{ DRAFT_WATERMARK_TEXT }}</span>
    </div>

    <header class="mb-3 border-b border-line pb-2 text-center">
      <p class="font-display text-base font-semibold text-ink">{{ schoolName }}</p>
      <h2 class="text-sm font-bold text-ink">{{ TITLE }}</h2>
      <p class="mt-0.5 text-xs text-ink-muted">
        <span class="font-mono tabular-nums text-ink">{{ run.reference }}</span>
        · <span class="tabular-nums">{{ run.pay_period.pay_schedule.name }}</span>
        · <span class="tabular-nums">{{ formatPeriodRange(run.pay_period) }}</span>
        · Pay date <span class="tabular-nums">{{ formatPayDate(run.pay_period.pay_date) }}</span>
      </p>
    </header>

    <div class="overflow-x-auto print:overflow-visible">
      <table class="w-full border-collapse">
        <thead>
          <tr>
            <th v-for="column in register.columns" :key="column.key" :class="isAmountColumn(column) ? AMOUNT_HEAD_CLASS : HEAD_CELL_CLASS">
              {{ column.label }}
            </th>
          </tr>
        </thead>
        <tbody v-if="hasRegisterRows">
          <tr v-for="row in register.rows" :key="row.key">
            <template v-for="column in register.columns" :key="`${row.key}-${column.key}`">
              <td v-if="column.key === 'employee'" :class="BODY_CELL_CLASS">
                <span class="block font-semibold">{{ row.employee_name }}</span>
                <span class="block font-mono text-ink-muted">{{ row.employee_no }}</span>
              </td>
              <td v-else-if="column.group === 'signature'" :class="BODY_CELL_CLASS">
                <span class="block border-b border-ink pb-3"></span>
              </td>
              <td v-else :class="AMOUNT_CELL_CLASS">{{ formatRegisterAmount(row.cells[column.key]) }}</td>
            </template>
          </tr>
          <tr class="font-bold">
            <template v-for="column in register.columns" :key="`total-${column.key}`">
              <td v-if="column.key === 'employee'" :class="BODY_CELL_CLASS">TOTAL ({{ register.rows.length }})</td>
              <td v-else-if="column.group === 'signature'" :class="BODY_CELL_CLASS"></td>
              <td v-else :class="AMOUNT_CELL_CLASS">{{ formatRegisterAmount(register.totals[column.key]) }}</td>
            </template>
          </tr>
        </tbody>
        <tbody v-else>
          <tr>
            <td :class="BODY_CELL_CLASS" :colspan="Math.max(register.columns.length, 1)">No employees in this run.</td>
          </tr>
        </tbody>
      </table>
    </div>

    <section v-if="register.employerTotals.length > 0" class="mt-3 text-xs">
      <h3 class="mb-1 font-bold text-ink">Employer share</h3>
      <ul class="flex flex-wrap gap-x-5 gap-y-1">
        <li v-for="entry in register.employerTotals" :key="entry.key">
          {{ entry.label }}: <span class="font-semibold tabular-nums">{{ formatPayrollAmount(entry.amount) }}</span>
        </li>
        <li>
          Total: <span class="font-bold tabular-nums">{{ formatPayrollAmount(register.employerTotal) }}</span>
        </li>
      </ul>
    </section>

    <footer class="mt-8 grid gap-6 text-xs sm:grid-cols-3">
      <div v-for="signature in SIGNATURES" :key="signature.key">
        <div class="border-b border-ink pb-6"></div>
        <p class="mt-1 font-semibold text-ink">{{ signature.label }}</p>
        <p class="text-ink-muted">Name and signature / Date</p>
      </div>
    </footer>
  </article>
</template>
