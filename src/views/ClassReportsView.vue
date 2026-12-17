<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useToast } from 'vue-toastification'
import { Download, Printer } from '@lucide/vue'
import { fetchClassRoster } from '@/services/classListService.js'
import { fetchClassRecord } from '@/services/gradingService.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { CLASS_RECORD_ROUTE_NAME, MY_CLASSES_ROUTE_NAME } from '@/routeNames.js'
import { buildSubjectText } from '@/utils/classListDisplay.js'
import { formatEnrollmentStudentName } from '@/utils/enrollmentDisplay.js'
import { buildQuarterOptions, listClassQuarters, pickQuarter, NO_QUARTERS_TEXT } from '@/utils/gradingQuarters.js'
import {
  buildDifficultyRows,
  buildProgressCard,
  buildSummaryRows,
  SUMMARY_CSV_COLUMNS,
} from '@/utils/classReportsDisplay.js'
import { buildCsvText, downloadCsvFile } from '@/utils/csvExport.js'
import { toIdText, toRecordId } from '@/utils/sectionForm.js'

const VALID_QUARTERS = ['1', '2', '3', '4']
const BACK_LABEL = 'Back to class record'
const MY_CLASSES_LABEL = 'My classes'
const NOT_FOUND_TEXT = 'This class does not exist.'
const FORBIDDEN_TEXT = 'You cannot open the reports for this class.'
const LOAD_FAILED_MESSAGE = 'Could not load the class record.'
const REPORT_TITLE = 'Reports & Print'
const PROGRESS_TITLE = 'Learner progress card'
const LEARNER_LABEL = 'Learner'
const DIFFICULTY_TITLE = 'Assessment difficulty & passing ratios'
const SUMMARY_TITLE = 'Class grade summary'
const PREPARED_LABEL = 'Prepared & Computed By'
const VERIFIED_LABEL = 'Verified & Approved By'
const TEACHER_CAPTION = 'Subject Teacher'
const PRINCIPAL_CAPTION = 'School Principal'
const EMPTY_STUDENTS_TEXT = 'No learners in this class yet.'
const NO_ACTIVITIES_TEXT = 'No activities yet.'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const SELECT_CLASS =
  'rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1'
const BACK_LINK_CLASS =
  'text-sm font-semibold text-accent hover:underline focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1'
const TABLE_HEAD_CELL_CLASS = 'border-b border-line px-2 py-1.5 text-xs font-semibold uppercase tracking-wider text-ink-muted'
const TABLE_CELL_CLASS = 'border-b border-line px-2 py-1.5 text-ink'
const TABLE_NUMBER_CELL_CLASS = 'border-b border-line px-2 py-1.5 text-right tabular-nums text-ink'

const route = useRoute()
const router = useRouter()
const toast = useToast()

const classRecord = ref(null)
const quarter = ref('')
const selectedStudentId = ref(null)
const isLoading = ref(false)
const isNotFound = ref(false)
const isForbidden = ref(false)
const isTrimester = ref(false)
const errorText = ref('')

const classId = computed(() => toRecordId(route.params.classId))
const sheetTitle = computed(() => `${REPORT_TITLE} · ${buildSubjectText(classRecord.value?.class?.subject)}`)
const activeStudents = computed(() =>
  (classRecord.value?.students ?? []).map((studentRow) => ({
    id: studentRow.student_id,
    name: formatEnrollmentStudentName(studentRow),
  })),
)
const quarterOptions = computed(() =>
  buildQuarterOptions(classRecord.value?.quarters, classRecord.value?.class?.school_year?.term_type),
)
const progressCard = computed(() => buildProgressCard(classRecord.value, selectedStudentId.value))
const difficultyRows = computed(() => buildDifficultyRows(classRecord.value))
const summaryRows = computed(() => buildSummaryRows(classRecord.value))
const teacherName = computed(() => classRecord.value?.class?.teacher?.name ?? '—')
const blockedText = computed(() => {
  if (isNotFound.value) return NOT_FOUND_TEXT
  if (isForbidden.value) return FORBIDDEN_TEXT
  if (isTrimester.value) return NO_QUARTERS_TEXT
  return errorText.value
})
const recordQuery = computed(() => ({ ...route.query, quarter: quarter.value }))

function showError(error, fallbackMessage) {
  const status = error.response?.status
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadReports() {
  classRecord.value = null
  isNotFound.value = false
  isForbidden.value = false
  isTrimester.value = false
  errorText.value = ''
  if (classId.value === null) {
    isNotFound.value = true
    return
  }
  isLoading.value = true
  try {
    let quarterText = toIdText(route.query.quarter)
    if (!VALID_QUARTERS.includes(quarterText)) {
      const rosterResponse = await fetchClassRoster(classId.value)
      const quarterNumbers = listClassQuarters(rosterResponse?.class)
      if (quarterNumbers.length === 0) {
        isTrimester.value = true
        return
      }
      quarterText = pickQuarter(quarterNumbers, '')
    }
    quarter.value = quarterText
    const response = await fetchClassRecord({ classId: classId.value, quarter: Number(quarterText) })
    classRecord.value = response?.class_record ?? null
    const studentRows = classRecord.value?.students ?? []
    if (!studentRows.some((studentRow) => studentRow.student_id === selectedStudentId.value)) {
      selectedStudentId.value = studentRows[0]?.student_id ?? null
    }
  } catch (error) {
    const status = error.response?.status
    isNotFound.value = status === 404
    isForbidden.value = status === HTTP_FORBIDDEN
    if (status === 422) errorText.value = error.response?.data?.message ?? LOAD_FAILED_MESSAGE
    if (!isNotFound.value) showError(error, LOAD_FAILED_MESSAGE)
  } finally {
    isLoading.value = false
  }
}

function changeQuarter(event) {
  const nextQuarter = event.target.value
  quarter.value = nextQuarter
  router.replace({ query: { ...route.query, quarter: nextQuarter } })
  loadReports()
}

function exportSummaryCsv() {
  if (!classRecord.value) return
  const fileName = `class-summary-${classId.value}-Q${quarter.value}.csv`
  downloadCsvFile(fileName, buildCsvText(SUMMARY_CSV_COLUMNS, summaryRows.value))
}

function printReports() {
  window.print()
}

watch(() => [classId.value, route.query.quarter], loadReports, { immediate: true })
</script>

<template>
  <div class="flex flex-wrap items-center justify-between gap-3 print:hidden">
    <div class="flex flex-wrap items-center gap-3">
      <RouterLink v-if="classId !== null" :to="{ name: CLASS_RECORD_ROUTE_NAME, params: { classId }, query: recordQuery }" :class="BACK_LINK_CLASS">
        {{ BACK_LABEL }}
      </RouterLink>
      <RouterLink :to="{ name: MY_CLASSES_ROUTE_NAME, query: route.query }" :class="BACK_LINK_CLASS">
        {{ MY_CLASSES_LABEL }}
      </RouterLink>
    </div>
    <div v-if="classRecord" class="flex flex-wrap items-end gap-2">
      <label class="text-sm font-semibold text-ink">
        Quarter
        <select :value="quarter" :class="[SELECT_CLASS, 'ml-1']" @change="changeQuarter">
          <option v-for="option in quarterOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
        </select>
      </label>
      <button type="button" :class="SECONDARY_BUTTON_CLASS" @click="exportSummaryCsv">
        <Download :size="16" aria-hidden="true" />
        Export CSV
      </button>
      <button type="button" :class="SECONDARY_BUTTON_CLASS" @click="printReports">
        <Printer :size="16" aria-hidden="true" />
        Print / Save PDF
      </button>
    </div>
  </div>

  <p v-if="isLoading && !classRecord" class="mt-4 text-sm text-ink-muted">Loading reports…</p>

  <section v-if="blockedText !== ''" class="mt-4 rounded-lg border border-line bg-surface px-4 py-12 text-center">
    <p class="text-sm font-bold text-ink">{{ blockedText }}</p>
  </section>

  <template v-if="classRecord">
    <section class="mt-4 rounded-lg border border-line bg-surface p-4 print:border-0 print:p-0">
      <h1 class="font-display text-lg font-semibold text-ink">{{ sheetTitle }}</h1>
      <p class="mt-1 text-sm text-ink-muted">
        {{ classRecord.class?.teacher?.name ?? '—' }} · {{ classRecord.class?.school_year?.name ?? '' }}
      </p>
    </section>

    <section class="mt-4 rounded-lg border border-line bg-surface p-4 print:border-0 print:p-0">
      <div class="flex flex-wrap items-end justify-between gap-3 print:hidden">
        <h2 class="font-display text-base font-semibold text-ink">{{ PROGRESS_TITLE }}</h2>
        <label class="text-sm font-semibold text-ink">
          {{ LEARNER_LABEL }}
          <select v-model="selectedStudentId" :class="[SELECT_CLASS, 'ml-1']" :disabled="activeStudents.length === 0">
            <option v-for="student in activeStudents" :key="student.id" :value="student.id">{{ student.name }}</option>
          </select>
        </label>
      </div>
      <p v-if="activeStudents.length === 0" class="mt-2 text-sm text-ink-muted">{{ EMPTY_STUDENTS_TEXT }}</p>
      <template v-else-if="progressCard">
        <p class="mt-2 hidden text-sm font-semibold text-ink print:block">{{ progressCard.name }}</p>
        <dl class="mt-3 grid gap-2 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <dt class="text-xs font-semibold uppercase tracking-wider text-ink-muted">Name</dt>
            <dd class="text-ink">{{ progressCard.name }}</dd>
          </div>
          <div>
            <dt class="text-xs font-semibold uppercase tracking-wider text-ink-muted">LRN</dt>
            <dd class="tabular-nums text-ink">{{ progressCard.lrn }}</dd>
          </div>
          <div>
            <dt class="text-xs font-semibold uppercase tracking-wider text-ink-muted">Sex</dt>
            <dd class="text-ink">{{ progressCard.sex }}</dd>
          </div>
          <div>
            <dt class="text-xs font-semibold uppercase tracking-wider text-ink-muted">Initial / Final / Remarks</dt>
            <dd class="tabular-nums text-ink">
              {{ progressCard.initialGrade }} · {{ progressCard.quarterlyGrade }} · {{ progressCard.remarks }}
            </dd>
          </div>
        </dl>
        <div class="mt-4 grid gap-4 lg:grid-cols-3">
          <div v-for="component in progressCard.components" :key="component.key" class="rounded-md border border-line p-3">
            <h3 class="text-sm font-semibold text-ink">{{ component.label }}</h3>
            <p class="mt-1 text-xs text-ink-muted">
              {{ component.percentage }}% × {{ component.weight }} = {{ component.weighted }}
            </p>
            <p v-if="component.assessments.length === 0" class="mt-2 text-xs text-ink-muted">{{ NO_ACTIVITIES_TEXT }}</p>
            <ul v-else class="mt-2 space-y-1 text-sm">
              <li v-for="assessment in component.assessments" :key="assessment.key" class="flex justify-between gap-2">
                <span class="text-ink">{{ assessment.title }}</span>
                <span class="tabular-nums text-ink-muted">
                  {{ assessment.scoreText }} / {{ assessment.highest }} ({{ assessment.percentText }})
                </span>
              </li>
            </ul>
          </div>
        </div>
      </template>
    </section>

    <section class="mt-4 rounded-lg border border-line bg-surface p-4 print:border-0 print:p-0">
      <h2 class="font-display text-base font-semibold text-ink">{{ DIFFICULTY_TITLE }}</h2>
      <div class="mt-2 overflow-x-auto">
        <table class="w-full text-left text-sm">
          <thead>
            <tr>
              <th scope="col" :class="TABLE_HEAD_CELL_CLASS">Category</th>
              <th scope="col" :class="TABLE_HEAD_CELL_CLASS">Assessment</th>
              <th scope="col" :class="[TABLE_HEAD_CELL_CLASS, 'text-right']">Perfect score</th>
              <th scope="col" :class="[TABLE_HEAD_CELL_CLASS, 'text-right']">Scored</th>
              <th scope="col" :class="[TABLE_HEAD_CELL_CLASS, 'text-right']">Mean</th>
              <th scope="col" :class="[TABLE_HEAD_CELL_CLASS, 'text-right']">Mean %</th>
              <th scope="col" :class="[TABLE_HEAD_CELL_CLASS, 'text-right']">Passed</th>
              <th scope="col" :class="[TABLE_HEAD_CELL_CLASS, 'text-right']">Difficulty</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in difficultyRows" :key="row.key">
              <td :class="TABLE_CELL_CLASS">{{ row.categoryLabel }}</td>
              <td :class="TABLE_CELL_CLASS">{{ row.title }}</td>
              <td :class="TABLE_NUMBER_CELL_CLASS">{{ row.highest }}</td>
              <td :class="TABLE_NUMBER_CELL_CLASS">{{ row.scoredCount }}</td>
              <td :class="TABLE_NUMBER_CELL_CLASS">{{ row.meanText }}</td>
              <td :class="TABLE_NUMBER_CELL_CLASS">{{ row.meanPercentText }}</td>
              <td :class="TABLE_NUMBER_CELL_CLASS">{{ row.passRatioText }}</td>
              <td :class="TABLE_NUMBER_CELL_CLASS">{{ row.difficultyLabel }}</td>
            </tr>
            <tr v-if="difficultyRows.length === 0">
              <td :colspan="8" class="px-2 py-4 text-center text-ink-muted">{{ NO_ACTIVITIES_TEXT }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section class="mt-4 rounded-lg border border-line bg-surface p-4 print:border-0 print:p-0">
      <h2 class="font-display text-base font-semibold text-ink">{{ SUMMARY_TITLE }}</h2>
      <div class="mt-2 overflow-x-auto">
        <table class="w-full text-left text-sm">
          <thead>
            <tr>
              <th scope="col" :class="TABLE_HEAD_CELL_CLASS">No.</th>
              <th scope="col" :class="TABLE_HEAD_CELL_CLASS">Student name</th>
              <th scope="col" :class="TABLE_HEAD_CELL_CLASS">LRN</th>
              <th scope="col" :class="TABLE_HEAD_CELL_CLASS">Sex</th>
              <th scope="col" :class="[TABLE_HEAD_CELL_CLASS, 'text-right']">WW</th>
              <th scope="col" :class="[TABLE_HEAD_CELL_CLASS, 'text-right']">PT</th>
              <th scope="col" :class="[TABLE_HEAD_CELL_CLASS, 'text-right']">QE</th>
              <th scope="col" :class="[TABLE_HEAD_CELL_CLASS, 'text-right']">Initial</th>
              <th scope="col" :class="[TABLE_HEAD_CELL_CLASS, 'text-right']">Final</th>
              <th scope="col" :class="TABLE_HEAD_CELL_CLASS">Remarks</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in summaryRows" :key="row.key">
              <td :class="TABLE_NUMBER_CELL_CLASS">{{ row.number }}</td>
              <td :class="TABLE_CELL_CLASS">{{ row.name }}</td>
              <td :class="[TABLE_CELL_CLASS, 'tabular-nums']">{{ row.lrn }}</td>
              <td :class="TABLE_CELL_CLASS">{{ row.sex }}</td>
              <td :class="TABLE_NUMBER_CELL_CLASS">{{ row.wwWeighted }}</td>
              <td :class="TABLE_NUMBER_CELL_CLASS">{{ row.ptWeighted }}</td>
              <td :class="TABLE_NUMBER_CELL_CLASS">{{ row.qaWeighted }}</td>
              <td :class="TABLE_NUMBER_CELL_CLASS">{{ row.initialGrade }}</td>
              <td :class="TABLE_NUMBER_CELL_CLASS">{{ row.quarterlyGrade }}</td>
              <td :class="TABLE_CELL_CLASS">{{ row.remarks }}</td>
            </tr>
            <tr v-if="summaryRows.length === 0">
              <td :colspan="10" class="px-2 py-4 text-center text-ink-muted">{{ EMPTY_STUDENTS_TEXT }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section class="mt-6 grid gap-8 text-sm sm:grid-cols-2">
      <div>
        <p class="text-xs font-semibold uppercase tracking-wider text-ink-muted">{{ PREPARED_LABEL }}</p>
        <p class="mt-6 border-t border-ink px-2 pt-1 font-semibold text-ink">{{ teacherName }}</p>
        <p class="text-xs text-ink-muted">{{ TEACHER_CAPTION }}</p>
      </div>
      <div>
        <p class="text-xs font-semibold uppercase tracking-wider text-ink-muted">{{ VERIFIED_LABEL }}</p>
        <p class="mt-6 border-t border-ink px-2 pt-1 text-ink">&nbsp;</p>
        <p class="text-xs text-ink-muted">{{ PRINCIPAL_CAPTION }}</p>
      </div>
    </section>
  </template>
</template>
