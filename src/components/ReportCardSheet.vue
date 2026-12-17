<script setup>
import { DESCRIPTOR_LEGEND } from '@/utils/reportCardDisplay.js'

const SHEET_TITLE = 'Report card'
const HEADER_CELL_CLASS = 'px-3 py-2 text-xs font-semibold uppercase tracking-wider text-ink-muted'

defineProps({
  reportCard: { type: Object, required: true },
  schoolName: { type: String, required: true },
})
</script>

<template>
  <article class="bg-surface text-ink">
    <header class="mb-4 border-b border-line pb-3 text-center">
      <p class="text-sm font-bold">{{ schoolName }}</p>
      <h2 class="font-display text-lg font-semibold">{{ SHEET_TITLE }}</h2>
    </header>
    <dl class="mb-4 grid grid-cols-2 gap-x-6 gap-y-1 text-sm">
      <div v-for="headerItem in reportCard.headerItems" :key="headerItem.key" class="flex gap-2">
        <dt class="w-24 shrink-0 text-ink-muted">{{ headerItem.label }}</dt>
        <dd class="min-w-0 font-semibold">{{ headerItem.text }}</dd>
      </div>
    </dl>
    <div v-if="reportCard.badges?.length > 0" class="mb-4 flex flex-wrap gap-2">
      <span
        v-for="badge in reportCard.badges"
        :key="badge"
        class="rounded-full border border-line bg-accent-soft px-2.5 py-0.5 text-xs font-semibold text-ink"
      >
        {{ badge }}
      </span>
    </div>
    <section v-for="block in reportCard.blocks" :key="block.title" class="mb-4 break-inside-avoid">
      <h3 class="mb-1 text-sm font-bold">{{ block.title }}</h3>
      <table class="w-full text-left text-sm">
        <thead class="bg-parchment">
          <tr>
            <th scope="col" :class="HEADER_CELL_CLASS">Subject</th>
            <th
              v-for="(quarterLabel, quarterIndex) in block.quarterLabels"
              :key="quarterIndex"
              scope="col"
              :class="[HEADER_CELL_CLASS, 'text-center']"
            >
              {{ quarterLabel }}
            </th>
            <th scope="col" :class="[HEADER_CELL_CLASS, 'text-center']">Final</th>
            <th scope="col" :class="HEADER_CELL_CLASS">Remarks</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="subjectRow in block.rows" :key="subjectRow.key" class="border-t border-line">
            <td class="px-3 py-1.5">{{ subjectRow.subjectText }}</td>
            <td
              v-for="(quarterText, quarterIndex) in subjectRow.quarterTexts"
              :key="quarterIndex"
              class="px-3 py-1.5 text-center tabular-nums"
            >
              {{ quarterText }}
            </td>
            <td class="px-3 py-1.5 text-center font-semibold tabular-nums">{{ subjectRow.finalText }}</td>
            <td class="px-3 py-1.5">{{ subjectRow.remarksText }}</td>
          </tr>
        </tbody>
      </table>
      <p class="mt-2 text-sm">
        General average:
        <span class="font-semibold tabular-nums">{{ block.averageText }}</span>
        <span class="text-ink-muted"> · {{ block.descriptorText }}</span>
      </p>
    </section>
    <section v-if="reportCard.hasRatings" class="mb-4 break-inside-avoid">
      <h3 class="mb-1 text-sm font-bold">Observed values</h3>
      <table class="w-full text-left text-sm">
        <thead class="bg-parchment">
          <tr>
            <th scope="col" :class="HEADER_CELL_CLASS">Value</th>
            <th
              v-for="column in reportCard.ratingColumns"
              :key="column.quarter"
              scope="col"
              :class="[HEADER_CELL_CLASS, 'text-center']"
            >
              {{ column.label }}
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="valueRow in reportCard.valuesGrid" :key="valueRow.key" class="border-t border-line">
            <td class="px-3 py-1.5">{{ valueRow.label }}</td>
            <td v-for="(cell, cellIndex) in valueRow.cells" :key="cellIndex" class="px-3 py-1.5 text-center">
              {{ cell }}
            </td>
          </tr>
        </tbody>
      </table>
      <h3 class="mb-1 mt-3 text-sm font-bold">Attendance</h3>
      <table class="w-full text-left text-sm">
        <thead class="bg-parchment">
          <tr>
            <th scope="col" :class="HEADER_CELL_CLASS">Month</th>
            <th
              v-for="column in reportCard.ratingColumns"
              :key="column.quarter"
              scope="col"
              :class="[HEADER_CELL_CLASS, 'text-center']"
            >
              {{ column.label }} (days present / absent / school days)
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="attendanceRow in reportCard.attendanceRows" :key="attendanceRow.month" class="border-t border-line">
            <td class="px-3 py-1.5">{{ attendanceRow.month }}</td>
            <td v-for="(cell, cellIndex) in attendanceRow.cells" :key="cellIndex" class="px-3 py-1.5 text-center tabular-nums">
              {{ cell.daysPresent }} / {{ cell.daysAbsent }} / {{ cell.schoolDays }}
            </td>
          </tr>
        </tbody>
      </table>
    </section>
    <dl class="grid grid-cols-1 gap-x-6 gap-y-0.5 border-t border-line pt-3 text-xs sm:grid-cols-2">
      <div v-for="legendRow in DESCRIPTOR_LEGEND" :key="legendRow.descriptor" class="flex gap-2">
        <dt class="font-semibold">{{ legendRow.descriptor }}</dt>
        <dd class="tabular-nums text-ink-muted">{{ legendRow.range }}</dd>
      </div>
    </dl>
  </article>
</template>
