<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { X } from '@lucide/vue'
import {
  ATTENDANCE_MONTHS,
  OBSERVED_VALUES,
  VALUE_RATING_OPTIONS,
  buildDaysPresentText,
  buildRatingsDraft,
} from '@/utils/reportCardAdviserDisplay.js'

const MODAL_TITLE = 'Values and attendance'
const SAVE_LABEL = 'Save ratings'
const CANCEL_LABEL = 'Cancel'
const CLOSE_LABEL = 'Close'
const QUARTER_LABEL = 'Quarter'
const VALUES_TITLE = 'Observed values'
const ATTENDANCE_TITLE = 'Attendance per month'
const MONTH_LABEL = 'Month'
const SCHOOL_DAYS_LABEL = 'School days'
const ABSENT_LABEL = 'Days absent'
const PRESENT_LABEL = 'Days present'
const FALLBACK_ERROR = 'Could not save the ratings.'

const MODAL_BACKDROP_CLASS = 'fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4'
const MODAL_PANEL_CLASS = 'max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-lg border border-line bg-surface p-4 shadow-lg'
const HEADER_CELL_CLASS = 'px-2 py-1.5 text-left text-xs font-semibold uppercase tracking-wide text-ink-muted'
const CELL_CLASS = 'border-t border-line px-2 py-1.5 text-sm text-ink'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-2 py-1.5 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1'
const LABEL_CLASS = 'mb-1 block text-sm font-semibold text-ink'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-accent bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const ERROR_CLASS = 'text-sm font-semibold text-danger'

const props = defineProps({
  card: { type: Object, required: true },
  quarters: { type: Array, required: true },
  isSaving: { type: Boolean, default: false },
  saveErrorText: { type: String, default: '' },
})

const emit = defineEmits(['save', 'close'])

const selectedQuarter = ref(props.quarters[0]?.quarter ?? 1)
const draft = reactive(buildRatingsDraft(props.card.ratings, selectedQuarter.value))
const localErrorText = ref('')

const quarterOptions = computed(() => props.quarters)
const headerText = computed(() => props.card.headerItems?.find((item) => item.key === 'name')?.text ?? '')

function applyDraft() {
  const nextDraft = buildRatingsDraft(props.card.ratings, selectedQuarter.value)
  for (const value of OBSERVED_VALUES) {
    draft.observed_values[value.key] = nextDraft.observed_values[value.key]
  }
  for (const { month } of ATTENDANCE_MONTHS) {
    draft.attendance[month] = { ...nextDraft.attendance[month] }
  }
  localErrorText.value = ''
}

watch(
  () => props.card,
  () => {
    if (!quarterOptions.value.some((quarter) => quarter.quarter === selectedQuarter.value)) {
      selectedQuarter.value = quarterOptions.value[0]?.quarter ?? 1
    }
    applyDraft()
  },
)

watch(selectedQuarter, applyDraft)

function changeQuarter(value) {
  selectedQuarter.value = Number(value)
}

function daysPresentText(month) {
  return buildDaysPresentText(draft.attendance[month].school_days, draft.attendance[month].days_absent)
}

function submit() {
  for (const { month } of ATTENDANCE_MONTHS) {
    const row = draft.attendance[month]
    const schoolDays = Number(row.school_days)
    const daysAbsent = Number(row.days_absent)
    if (!Number.isFinite(schoolDays) || !Number.isFinite(daysAbsent) || schoolDays < 0 || daysAbsent < 0) {
      localErrorText.value = `${month}: enter valid day counts.`
      return
    }
    if (daysAbsent > schoolDays) {
      localErrorText.value = `${month}: days absent cannot be more than the school days.`
      return
    }
  }
  const observedValues = {}
  for (const value of OBSERVED_VALUES) {
    const rating = draft.observed_values[value.key]
    if (rating !== '') observedValues[value.key] = rating
  }
  const attendance = {}
  for (const { month } of ATTENDANCE_MONTHS) {
    attendance[month] = {
      school_days: Number(draft.attendance[month].school_days),
      days_absent: Number(draft.attendance[month].days_absent),
    }
  }
  localErrorText.value = ''
  emit('save', { quarter: selectedQuarter.value, observed_values: observedValues, attendance })
}
</script>

<template>
  <div :class="MODAL_BACKDROP_CLASS" role="dialog" aria-modal="true" @click.self="emit('close')">
    <div :class="MODAL_PANEL_CLASS">
      <div class="flex items-start justify-between gap-3 border-b border-line pb-3">
        <div>
          <p class="text-xs font-semibold uppercase tracking-wide text-ink-muted">{{ MODAL_TITLE }}</p>
          <h3 class="text-base font-bold text-ink">{{ headerText }}</h3>
        </div>
        <button type="button" :class="SECONDARY_BUTTON_CLASS" :aria-label="CLOSE_LABEL" @click="emit('close')">
          <X :size="16" aria-hidden="true" />
          {{ CLOSE_LABEL }}
        </button>
      </div>

      <div class="space-y-4 py-3">
        <label class="block max-w-xs">
          <span :class="LABEL_CLASS">{{ QUARTER_LABEL }}</span>
          <select :value="selectedQuarter" :class="INPUT_CLASS" @change="changeQuarter($event.target.value)">
            <option v-for="quarter in quarterOptions" :key="quarter.quarter" :value="quarter.quarter">
              {{ quarter.label }}
            </option>
          </select>
        </label>

        <section>
          <h4 class="mb-2 text-sm font-bold text-ink">{{ VALUES_TITLE }}</h4>
          <div class="grid gap-3 sm:grid-cols-2">
            <label v-for="value in OBSERVED_VALUES" :key="value.key" class="block">
              <span :class="LABEL_CLASS">{{ value.label }}</span>
              <select v-model="draft.observed_values[value.key]" :class="INPUT_CLASS">
                <option value="">Not rated</option>
                <option v-for="option in VALUE_RATING_OPTIONS" :key="option.value" :value="option.value">
                  {{ option.label }}
                </option>
              </select>
            </label>
          </div>
        </section>

        <section>
          <h4 class="mb-2 text-sm font-bold text-ink">{{ ATTENDANCE_TITLE }}</h4>
          <div class="overflow-x-auto">
            <table class="w-full border-collapse text-sm">
              <thead>
                <tr>
                  <th :class="HEADER_CELL_CLASS">{{ MONTH_LABEL }}</th>
                  <th :class="HEADER_CELL_CLASS">{{ SCHOOL_DAYS_LABEL }}</th>
                  <th :class="HEADER_CELL_CLASS">{{ ABSENT_LABEL }}</th>
                  <th :class="HEADER_CELL_CLASS">{{ PRESENT_LABEL }}</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="{ month } in ATTENDANCE_MONTHS" :key="month">
                  <td :class="[CELL_CLASS, 'font-semibold']">{{ month }}</td>
                  <td :class="CELL_CLASS">
                    <input v-model="draft.attendance[month].school_days" type="number" min="0" max="31" :class="INPUT_CLASS" :aria-label="`${month} school days`" />
                  </td>
                  <td :class="CELL_CLASS">
                    <input v-model="draft.attendance[month].days_absent" type="number" min="0" max="31" :class="INPUT_CLASS" :aria-label="`${month} days absent`" />
                  </td>
                  <td :class="[CELL_CLASS, 'tabular-nums']">{{ daysPresentText(month) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <p v-if="localErrorText || saveErrorText" :class="ERROR_CLASS" role="alert">{{ localErrorText || saveErrorText }}</p>
      </div>

      <div class="flex justify-end gap-2 border-t border-line pt-3">
        <button type="button" :class="SECONDARY_BUTTON_CLASS" :disabled="isSaving" @click="emit('close')">{{ CANCEL_LABEL }}</button>
        <button type="button" :class="PRIMARY_BUTTON_CLASS" :disabled="isSaving" @click="submit">
          {{ isSaving ? 'Saving…' : SAVE_LABEL }}
        </button>
      </div>
    </div>
  </div>
</template>
