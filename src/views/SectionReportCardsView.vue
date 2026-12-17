<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useToast } from 'vue-toastification'
import { Printer, X } from '@lucide/vue'
import ReportCardRatingsModal from '@/components/ReportCardRatingsModal.vue'
import ReportCardSheet from '@/components/ReportCardSheet.vue'
import ReportCardSheetSkeleton from '@/components/ReportCardSheetSkeleton.vue'
import SkeletonRegion from '@/components/SkeletonRegion.vue'
import { saveAdvisoryReportCardRating } from '@/services/classListService.js'
import { fetchSectionReportCards } from '@/services/gradingService.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { MY_CLASSES_ROUTE_NAME } from '@/routeNames.js'
import { buildStatementSchoolName } from '@/utils/assessmentDisplay.js'
import { buildClassListQuery, readClassListQuery } from '@/utils/classListSearch.js'
import { REPORT_CARD_BREAK_CLASS } from '@/utils/gradingPrint.js'
import {
  buildUnfinalizedQuartersText,
  filterReportCardsByStrand,
  listStrandOptions,
} from '@/utils/reportCardAdviserDisplay.js'
import { buildSectionReportCards } from '@/utils/reportCardDisplay.js'
import { toRecordId } from '@/utils/sectionForm.js'

const HTTP_NOT_FOUND = 404
const HTTP_UNPROCESSABLE_ENTITY = 422
const BACK_LABEL = 'Back to my classes'
const NOT_FOUND_TEXT = 'This section does not exist.'
const FORBIDDEN_TEXT = 'You cannot open these report cards.'
const EMPTY_TEXT = 'No students in this section yet.'
const LOAD_FAILED_MESSAGE = 'Could not load the report cards.'
const SAVE_FAILED_MESSAGE = 'Could not save the ratings.'
const ALL_STRANDS_LABEL = 'All strands'
const ALL_STRANDS_VALUE = ''
const CHECKLIST_TITLE = 'Configuration checklist'
const SELECT_ALL_LABEL = 'Select all'
const PRINT_ALL_LABEL = 'Print selected'
const PRINT_LABEL = 'Print'
const RATE_LABEL = 'Rate values & attendance'
const PREVIEW_LABEL = 'Preview'
const DOWNLOAD_LABEL = 'Download'
const CLOSE_LABEL = 'Close'
const DONE_TEXT = 'Done'
const NOT_YET_TEXT = 'Not yet'
const SELECT_ROW_LABEL = 'Select'
const NO_BADGES = '—'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const BACK_LINK_CLASS =
  'text-sm font-semibold text-accent hover:underline focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1'
const SELECT_CLASS =
  'rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1'
const HEAD_CELL_CLASS = 'border-b border-line px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-ink-muted'
const CELL_CLASS = 'border-b border-line px-3 py-2 text-sm text-ink'
const BADGE_CLASS = 'rounded-full border border-line bg-accent-soft px-2 py-0.5 text-xs font-semibold text-ink'
const MODAL_BACKDROP_CLASS =
  'fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4 print:static print:block print:bg-transparent print:p-0'
const MODAL_PANEL_CLASS =
  'max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-lg border border-line bg-surface p-4 shadow-lg print:max-h-none print:overflow-visible print:border-0 print:p-0 print:shadow-none'

const route = useRoute()
const toast = useToast()

const reportCards = ref([])
const quarters = ref([])
const checklist = ref([])
const selectedKeys = ref([])
const strandFilter = ref(ALL_STRANDS_VALUE)
const previewCard = ref(null)
const ratingCard = ref(null)
const isSavingRatings = ref(false)
const ratingSaveErrorText = ref('')
const isLoaded = ref(false)
const isLoading = ref(false)
const isNotFound = ref(false)
const isForbidden = ref(false)
const reportErrorText = ref('')
let reportRequestId = 0

const sectionId = computed(() => toRecordId(route.params.sectionId))
const schoolName = buildStatementSchoolName(import.meta.env.VITE_SCHOOL_NAME)
const backQuery = computed(() => buildClassListQuery(readClassListQuery(route.query)))
const blockedText = computed(() => {
  if (isNotFound.value) return NOT_FOUND_TEXT
  if (isForbidden.value) return FORBIDDEN_TEXT
  return reportErrorText.value
})
const strandOptions = computed(() => listStrandOptions(reportCards.value))
const visibleCards = computed(() => filterReportCardsByStrand(reportCards.value, strandFilter.value))
const selectedCards = computed(() =>
  visibleCards.value.filter((card) => selectedKeys.value.includes(String(card.key))),
)
const unfinalizedText = computed(() => buildUnfinalizedQuartersText(quarters.value))
const canDownload = computed(() => unfinalizedText.value === '' && reportCards.value.length > 0)
const downloadBlockedText = computed(() =>
  unfinalizedText.value ? `Download is blocked until these quarters are finalized: ${unfinalizedText.value}.` : '',
)
const isAllVisibleSelected = computed(
  () => visibleCards.value.length > 0 && visibleCards.value.every((card) => selectedKeys.value.includes(String(card.key))),
)

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

function readErrorMessage(error, fallbackMessage) {
  const validationErrors = error.response?.data?.errors ?? {}
  const firstErrors = Object.values(validationErrors)[0]
  return firstErrors?.[0] ?? error.response?.data?.message ?? fallbackMessage
}

function resetReports() {
  reportCards.value = []
  quarters.value = []
  checklist.value = []
  selectedKeys.value = []
  isLoaded.value = false
  isNotFound.value = false
  isForbidden.value = false
  reportErrorText.value = ''
}

function applyLoadError(error) {
  const status = error.response?.status
  isNotFound.value = status === HTTP_NOT_FOUND
  isForbidden.value = status === HTTP_FORBIDDEN
  if (status === HTTP_UNPROCESSABLE_ENTITY) reportErrorText.value = error.response?.data?.message ?? LOAD_FAILED_MESSAGE
  if (!isNotFound.value) toastRequestError(error, LOAD_FAILED_MESSAGE)
}

async function loadReportCards({ preserveSelection = false } = {}) {
  const requestId = ++reportRequestId
  const previousSelection = [...selectedKeys.value]
  const previousStrand = strandFilter.value
  if (!preserveSelection) resetReports()
  if (sectionId.value === null) {
    isNotFound.value = true
    return
  }
  isLoading.value = true
  try {
    const sectionResponse = await fetchSectionReportCards(sectionId.value)
    if (requestId !== reportRequestId) return
    const cards = buildSectionReportCards(sectionResponse)
    reportCards.value = cards
    quarters.value = Array.isArray(sectionResponse?.quarters) ? sectionResponse.quarters : []
    checklist.value = Array.isArray(sectionResponse?.checklist) ? sectionResponse.checklist : []
    if (preserveSelection) {
      const cardKeys = cards.map((card) => String(card.key))
      selectedKeys.value = previousSelection.filter((key) => cardKeys.includes(key))
      strandFilter.value = previousStrand
    } else {
      selectedKeys.value = cards.map((card) => String(card.key))
    }
    isLoaded.value = true
  } catch (error) {
    if (requestId !== reportRequestId) return
    applyLoadError(error)
  } finally {
    if (requestId === reportRequestId) isLoading.value = false
  }
}

function cardStudentName(card) {
  return card.headerItems?.find((item) => item.key === 'name')?.text ?? ''
}

function isSelected(card) {
  return selectedKeys.value.includes(String(card.key))
}

function toggleSelect(card) {
  const key = String(card.key)
  if (selectedKeys.value.includes(key)) {
    selectedKeys.value = selectedKeys.value.filter((selectedKey) => selectedKey !== key)
  } else {
    selectedKeys.value = [...selectedKeys.value, key]
  }
}

function toggleSelectAll() {
  const visibleKeys = visibleCards.value.map((card) => String(card.key))
  if (isAllVisibleSelected.value) {
    selectedKeys.value = selectedKeys.value.filter((key) => !visibleKeys.includes(key))
  } else {
    selectedKeys.value = [...new Set([...selectedKeys.value, ...visibleKeys])]
  }
}

function openPreview(card) {
  previewCard.value = card
}

function closePreview() {
  previewCard.value = null
}

function openRatings(card) {
  ratingSaveErrorText.value = ''
  ratingCard.value = card
}

function closeRatings() {
  ratingCard.value = null
  ratingSaveErrorText.value = ''
}

function buildRatingRequestParams() {
  const params = {}
  const schoolYearId = toRecordId(route.query.school_year_id)
  if (schoolYearId !== null) params.school_year_id = schoolYearId
  const teacherId = toRecordId(route.query.teacher_id)
  if (teacherId !== null) params.teacher_id = teacherId
  const termNumber = toRecordId(route.query.term_number)
  if (termNumber !== null) params.term_number = termNumber
  if (sectionId.value !== null) params.section_id = sectionId.value
  return params
}

async function saveRatings(payload) {
  if (!ratingCard.value || isSavingRatings.value) return
  isSavingRatings.value = true
  ratingSaveErrorText.value = ''
  try {
    await saveAdvisoryReportCardRating({
      ...buildRatingRequestParams(),
      student_id: ratingCard.value.key,
      quarter: payload.quarter,
      observed_values: payload.observed_values,
      attendance: payload.attendance,
    })
    await loadReportCards({ preserveSelection: true })
    toast.success('Ratings saved.')
    closeRatings()
  } catch (error) {
    const status = error.response?.status
    if (status !== HTTP_UNAUTHORIZED && status !== HTTP_FORBIDDEN) {
      ratingSaveErrorText.value = readErrorMessage(error, SAVE_FAILED_MESSAGE)
    }
  } finally {
    isSavingRatings.value = false
  }
}

function getPageClass(cardIndex) {
  const isLastCard = cardIndex === reportCards.value.length - 1
  return [
    'print-page-statement rounded-lg border border-line bg-surface p-4 print:border-0 print:p-0',
    isLastCard ? '' : REPORT_CARD_BREAK_CLASS,
  ]
}

function printReportCards() {
  window.print()
}

watch(
  sectionId,
  () => {
    strandFilter.value = ALL_STRANDS_VALUE
    loadReportCards()
  },
  { immediate: true },
)
</script>

<template>
  <div class="flex flex-wrap items-center justify-between gap-3 print:hidden">
    <RouterLink :to="{ name: MY_CLASSES_ROUTE_NAME, query: backQuery }" :class="BACK_LINK_CLASS">
      {{ BACK_LABEL }}
    </RouterLink>
    <div class="flex flex-wrap items-center gap-2">
      <button
        type="button"
        :class="SECONDARY_BUTTON_CLASS"
        :disabled="!canDownload || selectedCards.length === 0"
        :title="downloadBlockedText"
        @click="printReportCards"
      >
        <Printer :size="16" aria-hidden="true" />
        {{ PRINT_ALL_LABEL }} ({{ selectedCards.length }})
      </button>
    </div>
  </div>

  <p v-if="downloadBlockedText" class="text-sm font-semibold text-danger print:hidden" role="status">{{ downloadBlockedText }}</p>

  <section v-if="checklist.length > 0" class="rounded-lg border border-line bg-surface px-4 py-3 print:hidden">
    <h2 class="mb-2 text-sm font-bold text-ink">{{ CHECKLIST_TITLE }}</h2>
    <ul class="flex flex-wrap gap-x-6 gap-y-1 text-sm">
      <li v-for="item in checklist" :key="item.key" class="flex items-center gap-2">
        <span
          :class="item.is_done ? 'font-semibold text-ink' : 'font-semibold text-ink-muted'"
        >{{ item.is_done ? DONE_TEXT : NOT_YET_TEXT }}</span>
        <span :class="item.is_done ? 'text-ink' : 'text-ink-muted'">{{ item.label }}</span>
      </li>
    </ul>
  </section>

  <SkeletonRegion v-if="isLoading && reportCards.length === 0" class="rounded-lg border border-line bg-surface p-4 print:hidden">
    <ReportCardSheetSkeleton />
  </SkeletonRegion>

  <section v-if="blockedText" class="rounded-lg border border-line bg-surface px-4 py-12 text-center print:hidden">
    <p class="text-sm font-bold text-ink">{{ blockedText }}</p>
  </section>

  <template v-else-if="isLoaded && reportCards.length > 0">
    <section class="rounded-lg border border-line bg-surface print:hidden">
      <div class="flex flex-wrap items-end justify-between gap-3 border-b border-line px-4 py-3">
        <label v-if="strandOptions.length > 0" class="flex flex-col">
          <span class="mb-1 text-sm font-semibold text-ink">Track / strand</span>
          <select v-model="strandFilter" :class="SELECT_CLASS">
            <option :value="ALL_STRANDS_VALUE">{{ ALL_STRANDS_LABEL }}</option>
            <option v-for="option in strandOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
          </select>
        </label>
        <label class="flex items-center gap-2 text-sm font-semibold text-ink">
          <input type="checkbox" :checked="isAllVisibleSelected" @change="toggleSelectAll" />
          {{ SELECT_ALL_LABEL }}
        </label>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full border-collapse text-sm">
          <thead>
            <tr>
              <th :class="HEAD_CELL_CLASS">{{ SELECT_ROW_LABEL }}</th>
              <th :class="HEAD_CELL_CLASS">Learner</th>
              <th :class="HEAD_CELL_CLASS">Strand</th>
              <th :class="HEAD_CELL_CLASS">Status</th>
              <th :class="HEAD_CELL_CLASS">Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="card in visibleCards" :key="card.key">
              <td :class="CELL_CLASS">
                <input
                  type="checkbox"
                  :checked="isSelected(card)"
                  :aria-label="`Select ${cardStudentName(card)}`"
                  @change="toggleSelect(card)"
                />
              </td>
              <td :class="[CELL_CLASS, 'font-semibold']">{{ cardStudentName(card) }}</td>
              <td :class="CELL_CLASS">{{ card.programName || NO_BADGES }}</td>
              <td :class="CELL_CLASS">
                <span v-if="card.badges.length > 0" class="flex flex-wrap gap-1">
                  <span v-for="badge in card.badges" :key="badge" :class="BADGE_CLASS">{{ badge }}</span>
                </span>
                <template v-else>{{ NO_BADGES }}</template>
              </td>
              <td :class="CELL_CLASS">
                <div class="flex flex-wrap gap-2">
                  <button type="button" :class="SECONDARY_BUTTON_CLASS" @click="openRatings(card)">{{ RATE_LABEL }}</button>
                  <button type="button" :class="SECONDARY_BUTTON_CLASS" @click="openPreview(card)">{{ PREVIEW_LABEL }}</button>
                  <button
                    type="button"
                    :class="SECONDARY_BUTTON_CLASS"
                    :disabled="!canDownload"
                    :title="downloadBlockedText"
                    @click="openPreview(card)"
                  >
                    {{ DOWNLOAD_LABEL }}
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
        <p v-if="visibleCards.length === 0" class="px-4 py-6 text-center text-sm text-ink-muted">{{ EMPTY_TEXT }}</p>
      </div>
    </section>

    <section
      v-for="(card, cardIndex) in selectedCards"
      v-show="!previewCard"
      :key="card.key"
      :class="getPageClass(cardIndex)"
    >
      <ReportCardSheet :report-card="card" :school-name="schoolName" />
    </section>
  </template>

  <p v-else-if="isLoaded && reportCards.length === 0" class="text-sm text-ink-muted print:hidden">{{ EMPTY_TEXT }}</p>

  <div v-if="previewCard" :class="MODAL_BACKDROP_CLASS" role="dialog" aria-modal="true" @click.self="closePreview">
    <div :class="MODAL_PANEL_CLASS">
      <div class="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3 print:hidden">
        <h3 class="text-base font-bold text-ink">{{ cardStudentName(previewCard) }}</h3>
        <div class="flex flex-wrap items-center gap-2">
          <button
            type="button"
            :class="SECONDARY_BUTTON_CLASS"
            :disabled="!canDownload"
            :title="downloadBlockedText"
            @click="printReportCards"
          >
            <Printer :size="16" aria-hidden="true" />
            {{ PRINT_LABEL }}
          </button>
          <button type="button" :class="SECONDARY_BUTTON_CLASS" @click="closePreview">
            <X :size="16" aria-hidden="true" />
            {{ CLOSE_LABEL }}
          </button>
        </div>
      </div>
      <p v-if="downloadBlockedText" class="pb-2 text-sm font-semibold text-danger print:hidden" role="status">{{ downloadBlockedText }}</p>
      <div class="print-page-statement pt-3 print:pt-0">
        <ReportCardSheet :report-card="previewCard" :school-name="schoolName" />
      </div>
    </div>
  </div>

  <ReportCardRatingsModal
    v-if="ratingCard"
    :card="ratingCard"
    :quarters="quarters"
    :is-saving="isSavingRatings"
    :save-error-text="ratingSaveErrorText"
    @save="saveRatings"
    @close="closeRatings"
  />
</template>
