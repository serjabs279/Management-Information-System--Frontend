<script setup>
import { computed, ref, watch } from 'vue'
import { AlertTriangle, TrendingDown, TrendingUp } from '@lucide/vue'
import { fetchClassAnalytics } from '@/services/gradingService.js'

const LOAD_FAILED_MESSAGE = 'Could not load the class analytics.'
const EMPTY_LEARNERS_TEXT = 'No learners in this class yet.'
const FAILING_TITLE = 'Failing grades'
const FAILING_NOTE = 'Below the passing grade of 75.'
const FAILING_EMPTY_TEXT = 'No learner is below the passing grade.'
const SUPPORT_TITLE = 'Needs support'
const SUPPORT_NOTE = 'Grade is 75 to 78. One weak score can push them below passing.'
const IMPROVING_TITLE = 'Improving since last quarter'
const DECLINING_TITLE = 'Declining since last quarter'
const NO_CHANGE_LIST_TEXT = 'No learners in this list.'
const STAT_LABELS = Object.freeze({
  learners: 'Learners',
  average: 'Average grade',
  passing: 'Passing rate',
  failing: 'Failing rate',
  highest: 'Highest / lowest',
  completion: 'Completion',
  missing: 'Missing marks',
})

const props = defineProps({
  classId: { type: Number, default: null },
  quarter: { type: Number, default: null },
  isOpen: { type: Boolean, default: false },
})

const analytics = ref(null)
const isLoading = ref(false)
const errorText = ref('')
let requestId = 0

const distributionMax = computed(() => {
  const buckets = analytics.value?.distribution ?? []
  return buckets.reduce((maxCount, bucket) => Math.max(maxCount, bucket.count), 0)
})

function barWidth(count) {
  if (!distributionMax.value) return '0%'
  return `${Math.max(Math.round((count * 100) / distributionMax.value), count > 0 ? 6 : 0)}%`
}

async function loadAnalytics() {
  if (!props.isOpen || !props.classId || !props.quarter) return
  const currentRequestId = ++requestId
  isLoading.value = true
  errorText.value = ''
  try {
    const response = await fetchClassAnalytics({ classId: props.classId, quarter: props.quarter })
    if (currentRequestId !== requestId) return
    analytics.value = response?.analytics ?? null
  } catch (error) {
    if (currentRequestId !== requestId) return
    errorText.value = error.response?.data?.message ?? LOAD_FAILED_MESSAGE
  } finally {
    if (currentRequestId === requestId) isLoading.value = false
  }
}

watch(() => [props.isOpen, props.classId, props.quarter], loadAnalytics, { immediate: true })
</script>

<template>
  <p v-if="isLoading" class="text-sm text-ink-muted">Loading analytics…</p>
  <p v-else-if="errorText !== ''" class="text-sm text-danger">{{ errorText }}</p>
  <template v-else-if="analytics">
    <p v-if="analytics.learner_count === 0" class="text-sm text-ink-muted">{{ EMPTY_LEARNERS_TEXT }}</p>
    <template v-else>
      <dl class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div class="rounded-lg border border-line bg-parchment px-4 py-3">
          <dt class="text-xs font-semibold uppercase tracking-wider text-ink-muted">{{ STAT_LABELS.learners }}</dt>
          <dd class="mt-1 text-2xl font-bold tabular-nums text-ink">{{ analytics.learner_count }}</dd>
        </div>
        <div class="rounded-lg border border-line bg-parchment px-4 py-3">
          <dt class="text-xs font-semibold uppercase tracking-wider text-ink-muted">{{ STAT_LABELS.average }}</dt>
          <dd class="mt-1 text-2xl font-bold tabular-nums text-ink">{{ analytics.average_grade ?? '—' }}</dd>
        </div>
        <div class="rounded-lg border border-line bg-parchment px-4 py-3">
          <dt class="text-xs font-semibold uppercase tracking-wider text-ink-muted">{{ STAT_LABELS.passing }}</dt>
          <dd class="mt-1 text-2xl font-bold tabular-nums text-success">{{ analytics.passing_rate }}%</dd>
          <p class="text-xs text-ink-muted">{{ STAT_LABELS.failing }} {{ analytics.failing_rate }}%</p>
        </div>
        <div class="rounded-lg border border-line bg-parchment px-4 py-3">
          <dt class="text-xs font-semibold uppercase tracking-wider text-ink-muted">{{ STAT_LABELS.highest }}</dt>
          <dd class="mt-1 text-2xl font-bold tabular-nums text-ink">
            {{ analytics.highest_grade ?? '—' }} <span class="text-base font-semibold text-ink-muted">/ {{ analytics.lowest_grade ?? '—' }}</span>
          </dd>
        </div>
        <div class="rounded-lg border border-line bg-parchment px-4 py-3 sm:col-span-2">
          <dt class="text-xs font-semibold uppercase tracking-wider text-ink-muted">{{ STAT_LABELS.completion }}</dt>
          <dd class="mt-1 text-2xl font-bold tabular-nums text-ink">{{ analytics.completion_percent }}%</dd>
          <div class="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-line">
            <div class="h-full rounded-full bg-accent" :style="{ width: `${analytics.completion_percent}%` }" />
          </div>
          <p class="mt-1 text-xs text-ink-muted">{{ analytics.filled_cells }} of {{ analytics.grade_cells }} score cells filled</p>
        </div>
        <div class="rounded-lg border border-line bg-parchment px-4 py-3 sm:col-span-2">
          <dt class="text-xs font-semibold uppercase tracking-wider text-ink-muted">{{ STAT_LABELS.missing }}</dt>
          <dd class="mt-1 text-2xl font-bold tabular-nums" :class="analytics.missing_marks > 0 ? 'text-warning' : 'text-ink'">
            {{ analytics.missing_marks }}
          </dd>
          <p class="mt-1 text-xs text-ink-muted">Blank score cells in this quarter</p>
        </div>
      </dl>

      <div class="mt-4 grid gap-3 lg:grid-cols-2">
        <section
          class="rounded-lg border p-4"
          :class="analytics.failing.length > 0 ? 'border-danger bg-surface' : 'border-line bg-surface'"
        >
          <div class="flex items-center gap-2">
            <AlertTriangle :size="18" aria-hidden="true" :class="analytics.failing.length > 0 ? 'text-danger' : 'text-success'" />
            <h4 class="text-sm font-semibold" :class="analytics.failing.length > 0 ? 'text-danger' : 'text-ink'">
              {{ FAILING_TITLE }}
            </h4>
            <span
              class="ml-auto rounded-full px-2 py-0.5 text-xs font-bold tabular-nums"
              :class="analytics.failing.length > 0 ? 'bg-danger text-on-accent' : 'bg-success-soft text-success'"
            >
              {{ analytics.failing.length }}
            </span>
          </div>
          <p class="mt-1 text-xs text-ink-muted">{{ FAILING_NOTE }}</p>
          <p v-if="analytics.failing.length === 0" class="mt-3 text-sm font-semibold text-success">{{ FAILING_EMPTY_TEXT }}</p>
          <ul v-else class="mt-3 space-y-1.5">
            <li
              v-for="learner in analytics.failing"
              :key="learner.student_id"
              class="flex items-center justify-between gap-3 rounded-md bg-surface px-3 py-1.5 text-sm"
            >
              <span class="text-ink">{{ learner.name }}</span>
              <span class="rounded bg-danger px-2 py-0.5 text-xs font-bold tabular-nums text-on-accent">{{ learner.grade }}</span>
            </li>
          </ul>
        </section>

        <section class="rounded-lg border border-warning bg-surface p-4">
          <div class="flex items-center gap-2">
            <h4 class="text-sm font-semibold text-warning">{{ SUPPORT_TITLE }}</h4>
            <span class="ml-auto rounded-full bg-warning px-2 py-0.5 text-xs font-bold tabular-nums text-on-accent">
              {{ analytics.needs_support.length }}
            </span>
          </div>
          <p class="mt-1 text-xs text-ink-muted">{{ SUPPORT_NOTE }}</p>
          <p v-if="analytics.needs_support.length === 0" class="mt-3 text-sm text-ink-muted">{{ NO_CHANGE_LIST_TEXT }}</p>
          <ul v-else class="mt-3 space-y-1.5">
            <li
              v-for="learner in analytics.needs_support"
              :key="learner.student_id"
              class="flex items-center justify-between gap-3 rounded-md bg-surface px-3 py-1.5 text-sm"
            >
              <span class="text-ink">{{ learner.name }}</span>
              <span class="rounded bg-warning-soft px-2 py-0.5 text-xs font-bold tabular-nums text-warning">{{ learner.grade }}</span>
            </li>
          </ul>
        </section>
      </div>

      <template v-if="analytics.previous_quarter !== null">
        <div class="mt-4 grid gap-3 lg:grid-cols-2">
          <section class="rounded-lg border border-line bg-surface p-4">
            <div class="flex items-center gap-2">
              <TrendingUp :size="18" aria-hidden="true" class="text-success" />
              <h4 class="text-sm font-semibold text-success">{{ IMPROVING_TITLE }}</h4>
              <span class="ml-auto rounded-full bg-success-soft px-2 py-0.5 text-xs font-bold tabular-nums text-success">
                {{ analytics.improving.length }}
              </span>
            </div>
            <p v-if="analytics.improving.length === 0" class="mt-3 text-sm text-ink-muted">{{ NO_CHANGE_LIST_TEXT }}</p>
            <ul v-else class="mt-3 space-y-1.5">
              <li
                v-for="learner in analytics.improving"
                :key="learner.student_id"
                class="flex items-center justify-between gap-3 rounded-md border border-line px-3 py-1.5 text-sm"
              >
                <span class="text-ink">{{ learner.name }}</span>
                <span class="flex items-center gap-2 tabular-nums">
                  <span class="text-ink-muted">{{ learner.previous_grade }} → {{ learner.grade }}</span>
                  <span class="rounded bg-success-soft px-2 py-0.5 text-xs font-bold text-success">+{{ learner.change }}</span>
                </span>
              </li>
            </ul>
          </section>

          <section class="rounded-lg border border-line bg-surface p-4">
            <div class="flex items-center gap-2">
              <TrendingDown :size="18" aria-hidden="true" class="text-danger" />
              <h4 class="text-sm font-semibold text-danger">{{ DECLINING_TITLE }}</h4>
              <span class="ml-auto rounded-full bg-danger/10 px-2 py-0.5 text-xs font-bold tabular-nums text-danger">
                {{ analytics.declining.length }}
              </span>
            </div>
            <p v-if="analytics.declining.length === 0" class="mt-3 text-sm text-ink-muted">{{ NO_CHANGE_LIST_TEXT }}</p>
            <ul v-else class="mt-3 space-y-1.5">
              <li
                v-for="learner in analytics.declining"
                :key="learner.student_id"
                class="flex items-center justify-between gap-3 rounded-md border border-line px-3 py-1.5 text-sm"
              >
                <span class="text-ink">{{ learner.name }}</span>
                <span class="flex items-center gap-2 tabular-nums">
                  <span class="text-ink-muted">{{ learner.previous_grade }} → {{ learner.grade }}</span>
                  <span class="rounded bg-danger/10 px-2 py-0.5 text-xs font-bold text-danger">{{ learner.change }}</span>
                </span>
              </li>
            </ul>
          </section>
        </div>
      </template>

      <section class="mt-4 rounded-lg border border-line bg-surface p-4">
        <h4 class="text-sm font-semibold text-ink">Grade distribution</h4>
        <ul class="mt-3 space-y-2">
          <li v-for="bucket in analytics.distribution" :key="bucket.label" class="grid grid-cols-[9rem_1fr_2rem] items-center gap-3 text-sm">
            <span class="truncate text-ink-muted" :title="bucket.label">{{ bucket.label }}</span>
            <span class="h-2 overflow-hidden rounded-full bg-line">
              <span class="block h-full rounded-full bg-accent" :style="{ width: barWidth(bucket.count) }" />
            </span>
            <span class="text-right font-semibold tabular-nums text-ink">{{ bucket.count }}</span>
          </li>
        </ul>
      </section>
    </template>
  </template>
</template>
