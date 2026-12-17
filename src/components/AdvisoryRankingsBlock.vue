<script setup>
import { computed, ref, watch } from 'vue'
import {
  ALL_GENDERS_KEY,
  buildRankingRows,
  buildRankingSummary,
  listRankingPeriodTabs,
  pickDefaultRankingPeriodKey,
} from '@/utils/advisoryRankingsDisplay.js'
import { STUDENT_GENDER_OPTIONS } from '@/utils/studentForm.js'

const PANEL_TITLE = 'Rankings'
const SEARCH_LABEL = 'Search learner or LRN'
const SEX_LABEL = 'Sex'
const ALL_SEX_LABEL = 'All learners'
const EMPTY_TEXT = 'No complete averages for this period yet.'
const HEAD_CELL_CLASS = 'border-b border-line px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-ink-muted'
const NUMBER_HEAD_CELL_CLASS = `${HEAD_CELL_CLASS} text-right`
const CELL_CLASS = 'border-b border-line px-3 py-2 text-ink'
const NUMBER_CELL_CLASS = 'border-b border-line px-3 py-2 tabular-nums text-ink'
const TAB_ACTIVE_CLASS = 'rounded-md border border-accent bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent'
const TAB_IDLE_CLASS =
  'rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1'
const INPUT_CLASS =
  'rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1'

const props = defineProps({
  rankings: { type: Object, required: true },
})

const activePeriodKey = ref(pickDefaultRankingPeriodKey(props.rankings))
const searchText = ref('')
const genderFilter = ref(ALL_GENDERS_KEY)

watch(
  () => props.rankings,
  (rankings) => {
    const keys = listRankingPeriodTabs(rankings).map((tab) => tab.key)
    if (!keys.includes(activePeriodKey.value)) activePeriodKey.value = pickDefaultRankingPeriodKey(rankings)
  },
)

const periodTabs = computed(() => listRankingPeriodTabs(props.rankings))
const activePeriod = computed(
  () => (props.rankings?.periods ?? []).find((period) => period.key === activePeriodKey.value) ?? null,
)
const summaryCards = computed(() => buildRankingSummary(activePeriod.value))
const rankingRows = computed(() =>
  buildRankingRows(activePeriod.value, { searchText: searchText.value, gender: genderFilter.value }),
)
</script>

<template>
  <section class="rounded-lg border border-line bg-surface print:hidden">
    <div class="border-b border-line px-4 py-3">
      <h2 class="text-sm font-bold text-ink">{{ PANEL_TITLE }}</h2>
    </div>

    <div class="flex flex-wrap gap-2 border-b border-line px-4 py-3">
      <button
        v-for="periodTab in periodTabs"
        :key="periodTab.key"
        type="button"
        :class="periodTab.key === activePeriodKey ? TAB_ACTIVE_CLASS : TAB_IDLE_CLASS"
        :aria-pressed="periodTab.key === activePeriodKey"
        @click="activePeriodKey = periodTab.key"
      >
        {{ periodTab.label }}
      </button>
    </div>

    <dl class="grid gap-3 border-b border-line px-4 py-3 sm:grid-cols-2 lg:grid-cols-5">
      <div v-for="card in summaryCards" :key="card.key" class="rounded-md border border-line bg-parchment/40 px-3 py-2">
        <dt class="text-xs font-semibold uppercase tracking-wide text-ink-muted">{{ card.label }}</dt>
        <dd class="text-lg font-bold tabular-nums text-ink">{{ card.value }}</dd>
      </div>
    </dl>

    <div class="flex flex-wrap items-end gap-3 border-b border-line px-4 py-3">
      <label class="min-w-56 flex-1">
        <span class="mb-1 block text-sm font-semibold text-ink">{{ SEARCH_LABEL }}</span>
        <input v-model="searchText" type="search" :class="[INPUT_CLASS, 'w-full']" />
      </label>
      <label>
        <span class="mb-1 block text-sm font-semibold text-ink">{{ SEX_LABEL }}</span>
        <select v-model="genderFilter" :class="INPUT_CLASS">
          <option :value="ALL_GENDERS_KEY">{{ ALL_SEX_LABEL }}</option>
          <option v-for="option in STUDENT_GENDER_OPTIONS" :key="option.value" :value="option.value">{{ option.label }}</option>
        </select>
      </label>
    </div>

    <p v-if="rankingRows.length === 0" class="px-4 py-6 text-center text-sm text-ink-muted">{{ EMPTY_TEXT }}</p>

    <div v-else class="overflow-x-auto">
      <table class="w-full border-collapse text-sm">
        <thead>
          <tr>
            <th :class="NUMBER_HEAD_CELL_CLASS">Rank</th>
            <th :class="HEAD_CELL_CLASS">Learner</th>
            <th :class="HEAD_CELL_CLASS">LRN</th>
            <th :class="HEAD_CELL_CLASS">Sex</th>
            <th :class="NUMBER_HEAD_CELL_CLASS">Average</th>
            <th :class="HEAD_CELL_CLASS">Honors</th>
            <th :class="HEAD_CELL_CLASS">Promotion</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in rankingRows" :key="row.key" class="hover:bg-accent-soft/40">
            <td :class="NUMBER_CELL_CLASS">{{ row.rank }}</td>
            <td :class="[CELL_CLASS, 'font-semibold']">{{ row.name }}</td>
            <td :class="CELL_CLASS">{{ row.lrn }}</td>
            <td :class="CELL_CLASS">{{ row.gender }}</td>
            <td :class="NUMBER_CELL_CLASS">{{ row.average }}</td>
            <td :class="CELL_CLASS">{{ row.honors }}</td>
            <td :class="CELL_CLASS">{{ row.promotion }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>
