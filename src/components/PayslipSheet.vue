<script setup>
import { computed } from 'vue'
import {
  formatPayrollAmount,
  getCategoryLabel,
  getPayBasisLabel,
  splitItemLines,
} from '@/utils/payrollRunDisplay.js'
import { formatPayDate, formatPeriodRange } from '@/utils/payPeriodDisplay.js'

const TITLE = 'Payslip'
const DRAFT_WATERMARK_TEXT = 'DRAFT'
const LABEL_CLASS = 'text-xs font-semibold uppercase tracking-wider text-ink-muted'
const CELL_CLASS = 'py-1 pr-2 text-left'
const AMOUNT_CELL_CLASS = 'py-1 pl-2 text-right tabular-nums'

const props = defineProps({
  payslipItem: { type: Object, required: true },
  run: { type: Object, required: true },
  schoolName: { type: String, required: true },
})

const itemLines = computed(() => splitItemLines(props.payslipItem))
const isDraftRun = computed(() => props.run?.status === 'draft')

function hasEmployerAmount(line) {
  return line.employer_amount !== null && line.employer_amount !== undefined
}
</script>

<template>
  <article class="print-page-statement relative overflow-hidden rounded-lg border border-line bg-surface p-6 print:border-0 print:p-0">
    <div v-if="isDraftRun" class="pointer-events-none absolute inset-0 flex items-center justify-center" aria-hidden="true">
      <span class="-rotate-12 select-none text-7xl font-bold text-danger opacity-25">{{ DRAFT_WATERMARK_TEXT }}</span>
    </div>

    <header class="mb-4 border-b border-line pb-3 text-center">
      <p class="font-display text-lg font-semibold text-ink">{{ schoolName }}</p>
      <h2 class="text-sm font-bold text-ink">{{ TITLE }}</h2>
      <p class="mt-1 text-sm text-ink-muted">
        <span class="font-mono tabular-nums text-ink">{{ run.reference }}</span>
        · <span class="tabular-nums">{{ formatPeriodRange(run.pay_period) }}</span>
        · Pay date <span class="tabular-nums">{{ formatPayDate(run.pay_period.pay_date) }}</span>
      </p>
    </header>

    <dl class="mb-4 grid gap-2 text-sm sm:grid-cols-2">
      <div class="flex gap-2">
        <dt :class="[LABEL_CLASS, 'w-28 shrink-0']">Employee</dt>
        <dd class="font-semibold text-ink">{{ payslipItem.employee_name }}</dd>
      </div>
      <div class="flex gap-2">
        <dt :class="[LABEL_CLASS, 'w-28 shrink-0']">Employee no.</dt>
        <dd class="font-mono text-ink">{{ payslipItem.employee_no }}</dd>
      </div>
      <div class="flex gap-2">
        <dt :class="[LABEL_CLASS, 'w-28 shrink-0']">Pay basis</dt>
        <dd class="text-ink">{{ getPayBasisLabel(payslipItem.pay_basis) }}</dd>
      </div>
      <div class="flex gap-2">
        <dt :class="[LABEL_CLASS, 'w-28 shrink-0']">Monthly basic</dt>
        <dd class="tabular-nums text-ink">{{ formatPayrollAmount(payslipItem.monthly_basic) }}</dd>
      </div>
    </dl>

    <div class="mb-4 grid gap-2 text-sm sm:grid-cols-3">
      <div class="rounded-md border border-line px-3 py-2">
        <p :class="LABEL_CLASS">Gross pay</p>
        <p class="font-semibold tabular-nums text-ink">{{ formatPayrollAmount(payslipItem.gross_pay) }}</p>
      </div>
      <div class="rounded-md border border-line px-3 py-2">
        <p :class="LABEL_CLASS">Deductions</p>
        <p class="font-semibold tabular-nums text-ink">{{ formatPayrollAmount(payslipItem.deductions_total) }}</p>
      </div>
      <div class="rounded-md border border-line px-3 py-2">
        <p :class="LABEL_CLASS">Net pay</p>
        <p class="font-bold tabular-nums text-ink">{{ formatPayrollAmount(payslipItem.net_pay) }}</p>
      </div>
    </div>

    <section class="mb-4">
      <h3 class="mb-1 text-sm font-bold text-ink">Earnings</h3>
      <table class="w-full text-sm">
        <thead>
          <tr class="border-b border-line text-xs uppercase tracking-wider text-ink-muted">
            <th :class="CELL_CLASS">Item</th>
            <th :class="CELL_CLASS">Type</th>
            <th :class="[AMOUNT_CELL_CLASS, 'w-32']">Amount</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="line in itemLines.earnings" :key="line.id" class="border-b border-line">
            <td :class="CELL_CLASS">{{ line.name }}</td>
            <td :class="[CELL_CLASS, 'text-ink-muted']">{{ getCategoryLabel(line.category) }}</td>
            <td :class="AMOUNT_CELL_CLASS">{{ formatPayrollAmount(line.amount) }}</td>
          </tr>
          <tr class="font-semibold">
            <td :class="CELL_CLASS" colspan="2">Total gross pay</td>
            <td :class="AMOUNT_CELL_CLASS">{{ formatPayrollAmount(payslipItem.gross_pay) }}</td>
          </tr>
        </tbody>
      </table>
    </section>

    <section class="mb-4">
      <h3 class="mb-1 text-sm font-bold text-ink">Deductions</h3>
      <table class="w-full text-sm">
        <thead>
          <tr class="border-b border-line text-xs uppercase tracking-wider text-ink-muted">
            <th :class="CELL_CLASS">Item</th>
            <th :class="CELL_CLASS">Type</th>
            <th :class="[AMOUNT_CELL_CLASS, 'w-28']">Employee</th>
            <th :class="[AMOUNT_CELL_CLASS, 'w-28']">Employer</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="line in itemLines.deductions" :key="line.id" class="border-b border-line">
            <td :class="CELL_CLASS">{{ line.name }}</td>
            <td :class="[CELL_CLASS, 'text-ink-muted']">{{ getCategoryLabel(line.category) }}</td>
            <td :class="AMOUNT_CELL_CLASS">{{ formatPayrollAmount(line.amount) }}</td>
            <td :class="AMOUNT_CELL_CLASS">{{ hasEmployerAmount(line) ? formatPayrollAmount(line.employer_amount) : '—' }}</td>
          </tr>
          <tr class="font-semibold">
            <td :class="CELL_CLASS" colspan="2">Total deductions</td>
            <td :class="AMOUNT_CELL_CLASS">{{ formatPayrollAmount(payslipItem.deductions_total) }}</td>
            <td :class="AMOUNT_CELL_CLASS">{{ formatPayrollAmount(payslipItem.employer_contributions_total) }}</td>
          </tr>
        </tbody>
      </table>
    </section>

    <section v-if="itemLines.employer.length > 0" class="mb-4">
      <h3 class="mb-1 text-sm font-bold text-ink">Employer contributions</h3>
      <ul class="text-sm">
        <li v-for="line in itemLines.employer" :key="`employer-${line.id}`" class="flex justify-between border-b border-line py-1">
          <span>{{ line.name }}</span>
          <span class="tabular-nums">{{ formatPayrollAmount(line.amount) }}</span>
        </li>
        <li class="flex justify-between py-1 font-semibold">
          <span>Total employer share</span>
          <span class="tabular-nums">{{ formatPayrollAmount(payslipItem.employer_contributions_total) }}</span>
        </li>
      </ul>
    </section>

    <footer class="mt-8 grid gap-6 text-sm sm:grid-cols-2">
      <div>
        <div class="border-b border-ink pb-6"></div>
        <p class="mt-1 text-xs text-ink-muted">Received by (employee signature)</p>
      </div>
      <div>
        <div class="border-b border-ink pb-6"></div>
        <p class="mt-1 text-xs text-ink-muted">Date received</p>
      </div>
    </footer>
  </article>
</template>
