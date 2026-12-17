<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { X } from '@lucide/vue'
import { hideAdvisorySubject, renameAdvisorySubject, saveAdvisoryGradeOverride } from '@/services/classListService.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import {
  FINAL_PERIOD_KEY,
  FINAL_PERIOD_LABEL,
  buildMatrixPeriodTabs,
  buildMatrixRows,
  buildOverrideLogRows,
  buildStudentDetail,
  getQuarterFromPeriodKey,
  isCompositeSubject,
  isQuarterPeriodKey,
  listQuarterSubjects,
  pickDefaultPeriodKey,
} from '@/utils/advisoryMatrixDisplay.js'

const PANEL_TITLE = 'Grade matrix'
const EMPTY_SUBJECTS_TEXT = 'No subjects in the curriculum for this section yet.'
const EMPTY_STUDENTS_TEXT = 'No students in this section yet.'
const EMPTY_GRADE_TEXT = '—'
const NUMBER_LABEL = 'No.'
const LEARNER_LABEL = 'Learner'
const SEX_LABEL = 'Sex'
const AVERAGE_LABEL = 'General average'
const RANK_LABEL = 'Rank'
const DETAIL_TITLE = 'Student grades'
const CLOSE_LABEL = 'Close'
const MANAGE_SUBJECTS_LABEL = 'Manage subjects'
const MANAGE_SUBJECTS_TITLE = 'Manage subjects'
const OVERRIDE_TITLE = 'Override grade'
const OVERRIDE_SAVE_LABEL = 'Save override'
const OVERRIDE_HINT = 'The teacher grade stays in the class record. The new grade applies to the matrix and the report card.'
const RENAME_SAVE_LABEL = 'Save name'
const REMOVE_LABEL = 'Remove'
const REMOVE_CONFIRM_LABEL = 'Confirm remove'
const LOG_TITLE = 'Override log'
const NO_LOGS_TEXT = 'No adviser changes yet.'
const SHOW_LOG_LABEL = 'Show log'
const HIDE_LOG_LABEL = 'Hide log'
const SUBJECT_NAME_LABEL = 'Subject name'
const RENAME_BUTTON_LABEL = 'Rename'
const CANCEL_LABEL = 'Cancel'
const OVERRIDE_FALLBACK_MESSAGE = 'Could not save the override.'
const SUBJECT_FALLBACK_MESSAGE = 'Could not update the subject.'

const TAB_ACTIVE_CLASS = 'rounded-md border border-accent bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent'
const TAB_IDLE_CLASS =
  'rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1'
const CELL_CLASS = 'border-b border-line px-3 py-2 text-ink'
const NUMBER_CELL_CLASS = 'border-b border-line px-3 py-2 tabular-nums text-ink'
const GRADE_BUTTON_CLASS =
  'rounded px-1.5 py-0.5 font-semibold text-accent hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1'
const HEAD_CELL_CLASS = 'border-b border-line px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-ink-muted'
const NUMBER_HEAD_CELL_CLASS = `${HEAD_CELL_CLASS} text-right`
const MODAL_BACKDROP_CLASS = 'fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4 print:hidden'
const MODAL_PANEL_CLASS = 'max-h-[85vh] w-full max-w-3xl overflow-y-auto rounded-lg border border-line bg-surface p-4 shadow-lg'
const CLOSE_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-accent bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const DANGER_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-danger/40 bg-surface px-3 py-1.5 text-sm font-semibold text-danger hover:bg-danger/10 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1'
const LABEL_CLASS = 'mb-1 block text-sm font-semibold text-ink'
const ERROR_CLASS = 'text-sm font-semibold text-danger'

const props = defineProps({
  gradeMatrix: { type: Object, required: true },
  requestParams: { type: Object, default: () => ({}) },
})

const emit = defineEmits(['updated'])

const activePeriodKey = ref(pickDefaultPeriodKey(props.gradeMatrix))
const selectedStudentId = ref(null)
const isLogVisible = ref(false)
const isManageOpen = ref(false)
const renameDrafts = reactive({})
const subjectErrorText = ref('')
const isSubjectSaving = ref(false)
const pendingRemoveEntryId = ref(null)
const overrideTarget = ref(null)
const overrideGrade = ref('')
const overrideReason = ref('')
const overrideErrorText = ref('')
const isOverrideSaving = ref(false)

watch(
  () => props.gradeMatrix,
  (gradeMatrix) => {
    activePeriodKey.value = pickDefaultPeriodKey(gradeMatrix)
    selectedStudentId.value = null
  },
)

const periodTabs = computed(() => buildMatrixPeriodTabs(props.gradeMatrix))
const subjectColumns = computed(() => (Array.isArray(props.gradeMatrix.subjects) ? props.gradeMatrix.subjects : []))
const matrixRows = computed(() => buildMatrixRows(props.gradeMatrix, activePeriodKey.value))
const isQuarterPeriod = computed(() => isQuarterPeriodKey(activePeriodKey.value))
const selectedDetail = computed(() =>
  selectedStudentId.value === null ? null : buildStudentDetail(props.gradeMatrix, selectedStudentId.value),
)
const logRows = computed(() => buildOverrideLogRows(props.gradeMatrix.override_logs))
const subjectManageRows = computed(() => listQuarterSubjects(props.gradeMatrix))
const activePeriodLabel = computed(
  () => periodTabs.value.find((period) => period.key === activePeriodKey.value)?.label ?? FINAL_PERIOD_LABEL,
)

function pickPeriod(periodKey) {
  activePeriodKey.value = periodKey
}

function openStudent(studentId) {
  selectedStudentId.value = studentId
}

function closeStudent() {
  selectedStudentId.value = null
}

function displayGrade(cell) {
  return cell === EMPTY_GRADE_TEXT ? EMPTY_GRADE_TEXT : cell
}

function readErrorMessage(error, fallbackMessage) {
  const validationErrors = error.response?.data?.errors ?? {}
  const firstErrors = Object.values(validationErrors)[0]
  return firstErrors?.[0] ?? error.response?.data?.message ?? fallbackMessage
}

function openOverride(row, cellIndex) {
  if (!isQuarterPeriod.value) return
  const subject = subjectColumns.value[cellIndex]
  const quarter = getQuarterFromPeriodKey(activePeriodKey.value)
  if (!subject || quarter === null || isCompositeSubject(subject)) return
  overrideTarget.value = {
    studentId: row.studentId,
    studentName: row.name,
    subject,
    quarter,
    currentGrade: row.cells[cellIndex],
  }
  overrideGrade.value = row.cells[cellIndex] === EMPTY_GRADE_TEXT ? '' : row.cells[cellIndex]
  overrideReason.value = ''
  overrideErrorText.value = ''
}

function closeOverride() {
  overrideTarget.value = null
  overrideErrorText.value = ''
}

async function submitOverride() {
  if (!overrideTarget.value || isOverrideSaving.value) return
  const gradeNumber = Number(overrideGrade.value)
  if (overrideGrade.value === '' || !Number.isInteger(gradeNumber) || gradeNumber < 0 || gradeNumber > 100) {
    overrideErrorText.value = 'Enter a whole-number grade from 0 to 100.'
    return
  }
  if (String(overrideReason.value).trim().length < 3) {
    overrideErrorText.value = 'Enter a reason for the change.'
    return
  }
  isOverrideSaving.value = true
  overrideErrorText.value = ''
  try {
    const response = await saveAdvisoryGradeOverride({
      ...props.requestParams,
      student_id: overrideTarget.value.studentId,
      curriculum_entry_id: overrideTarget.value.subject.curriculum_entry_id,
      quarter: overrideTarget.value.quarter,
      grade: gradeNumber,
      reason: String(overrideReason.value).trim(),
    })
    emit('updated', response?.grade_matrix ?? null)
    closeOverride()
  } catch (error) {
    const status = error.response?.status
    if (status !== HTTP_UNAUTHORIZED && status !== HTTP_FORBIDDEN) {
      overrideErrorText.value = readErrorMessage(error, OVERRIDE_FALLBACK_MESSAGE)
    }
  } finally {
    isOverrideSaving.value = false
  }
}

function openManage() {
  subjectErrorText.value = ''
  pendingRemoveEntryId.value = null
  for (const row of subjectManageRows.value) {
    renameDrafts[row.entryId] = row.name
  }
  isManageOpen.value = true
}

function closeManage() {
  isManageOpen.value = false
  subjectErrorText.value = ''
}

async function submitRename(row) {
  if (isSubjectSaving.value) return
  const name = String(renameDrafts[row.entryId] ?? '').trim()
  if (name === '') {
    subjectErrorText.value = 'Enter a subject name.'
    return
  }
  isSubjectSaving.value = true
  subjectErrorText.value = ''
  try {
    const response = await renameAdvisorySubject({ ...props.requestParams, curriculum_entry_id: row.entryId, name })
    emit('updated', response?.grade_matrix ?? null)
    if (response?.grade_matrix) {
      for (const subjectRow of listQuarterSubjects(response.grade_matrix)) {
        renameDrafts[subjectRow.entryId] = subjectRow.name
      }
    }
  } catch (error) {
    subjectErrorText.value = readErrorMessage(error, SUBJECT_FALLBACK_MESSAGE)
  } finally {
    isSubjectSaving.value = false
  }
}

async function confirmRemove(row) {
  if (isSubjectSaving.value) return
  if (pendingRemoveEntryId.value !== row.entryId) {
    pendingRemoveEntryId.value = row.entryId
    return
  }
  isSubjectSaving.value = true
  subjectErrorText.value = ''
  try {
    const response = await hideAdvisorySubject({ ...props.requestParams, curriculum_entry_id: row.entryId })
    emit('updated', response?.grade_matrix ?? null)
    pendingRemoveEntryId.value = null
    if (response?.grade_matrix) {
      for (const subjectRow of listQuarterSubjects(response.grade_matrix)) {
        renameDrafts[subjectRow.entryId] = subjectRow.name
      }
    }
  } catch (error) {
    subjectErrorText.value = readErrorMessage(error, SUBJECT_FALLBACK_MESSAGE)
  } finally {
    isSubjectSaving.value = false
  }
}
</script>

<template>
  <section class="rounded-lg border border-line bg-surface print:hidden">
    <div class="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
      <h2 class="text-sm font-bold text-ink">{{ PANEL_TITLE }}</h2>
      <button v-if="subjectColumns.length > 0" type="button" :class="CLOSE_BUTTON_CLASS" @click="openManage">
        {{ MANAGE_SUBJECTS_LABEL }}
      </button>
    </div>

    <div v-if="subjectColumns.length === 0" class="px-4 py-6 text-center text-sm text-ink-muted">
      {{ EMPTY_SUBJECTS_TEXT }}
    </div>

    <template v-else>
      <div class="flex flex-wrap gap-2 border-b border-line px-4 py-3">
        <button
          v-for="periodTab in periodTabs"
          :key="periodTab.key"
          type="button"
          :class="periodTab.key === activePeriodKey ? TAB_ACTIVE_CLASS : TAB_IDLE_CLASS"
          :aria-pressed="periodTab.key === activePeriodKey"
          @click="pickPeriod(periodTab.key)"
        >
          {{ periodTab.label }}
        </button>
        <p v-if="isQuarterPeriod" class="w-full text-xs text-ink-muted">
          Click a grade to override it. A reason is required and the change is logged.
        </p>
      </div>

      <div v-if="matrixRows.length === 0" class="px-4 py-6 text-center text-sm text-ink-muted">
        {{ EMPTY_STUDENTS_TEXT }}
      </div>

      <div v-else class="overflow-x-auto">
        <table class="w-full border-collapse text-sm">
          <thead>
            <tr>
              <th :class="NUMBER_HEAD_CELL_CLASS">{{ NUMBER_LABEL }}</th>
              <th :class="HEAD_CELL_CLASS">{{ LEARNER_LABEL }}</th>
              <th :class="HEAD_CELL_CLASS">{{ SEX_LABEL }}</th>
              <th v-for="(subject, subjectIndex) in subjectColumns" :key="subject.key ?? subject.curriculum_entry_id ?? subjectIndex" :class="HEAD_CELL_CLASS">
                {{ subject.name }}
                <span
                  v-if="isCompositeSubject(subject)"
                  class="ml-1 rounded bg-accent-soft px-1 text-[10px] font-semibold normal-case tracking-normal text-ink"
                >composite</span>
              </th>
              <th :class="NUMBER_HEAD_CELL_CLASS">{{ AVERAGE_LABEL }}</th>
              <th :class="NUMBER_HEAD_CELL_CLASS">{{ RANK_LABEL }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in matrixRows" :key="row.key" class="hover:bg-accent-soft/40">
              <td :class="NUMBER_CELL_CLASS">{{ row.number }}</td>
              <td :class="CELL_CLASS">
                <button
                  type="button"
                  class="font-semibold text-accent hover:underline focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1"
                  :aria-label="`Open grades of ${row.name}`"
                  @click="openStudent(row.studentId)"
                >
                  {{ row.name }}
                </button>
              </td>
              <td :class="CELL_CLASS">{{ row.gender }}</td>
              <td v-for="(cell, cellIndex) in row.cells" :key="cellIndex" :class="NUMBER_CELL_CLASS">
                <button
                  v-if="isQuarterPeriod && !isCompositeSubject(subjectColumns[cellIndex])"
                  type="button"
                  :class="GRADE_BUTTON_CLASS"
                  :aria-label="`Override grade of ${row.name} in ${subjectColumns[cellIndex]?.name}`"
                  @click="openOverride(row, cellIndex)"
                >
                  {{ displayGrade(cell) }}
                </button>
                <template v-else>{{ displayGrade(cell) }}</template>
              </td>
              <td :class="NUMBER_CELL_CLASS">{{ row.average }}</td>
              <td :class="NUMBER_CELL_CLASS">{{ row.rank }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="border-t border-line px-4 py-3">
        <button type="button" class="text-sm font-semibold text-accent hover:underline" @click="isLogVisible = !isLogVisible">
          {{ isLogVisible ? HIDE_LOG_LABEL : SHOW_LOG_LABEL }} · {{ LOG_TITLE }} ({{ logRows.length }})
        </button>
        <div v-if="isLogVisible" class="mt-3 overflow-x-auto">
          <p v-if="logRows.length === 0" class="text-sm text-ink-muted">{{ NO_LOGS_TEXT }}</p>
          <table v-else class="w-full border-collapse text-sm">
            <thead>
              <tr>
                <th :class="HEAD_CELL_CLASS">Date</th>
                <th :class="HEAD_CELL_CLASS">Action</th>
                <th :class="HEAD_CELL_CLASS">By</th>
                <th :class="HEAD_CELL_CLASS">Target</th>
                <th :class="HEAD_CELL_CLASS">Change</th>
                <th :class="HEAD_CELL_CLASS">Reason</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="logRow in logRows" :key="logRow.id">
                <td :class="CELL_CLASS">{{ logRow.date }}</td>
                <td :class="CELL_CLASS">{{ logRow.action }}</td>
                <td :class="CELL_CLASS">{{ logRow.actor }}</td>
                <td :class="CELL_CLASS">{{ logRow.target }}<span v-if="logRow.subject" class="text-ink-muted"> · {{ logRow.subject }}</span></td>
                <td :class="CELL_CLASS">{{ logRow.change }}</td>
                <td :class="CELL_CLASS">{{ logRow.reason }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </template>
  </section>

  <div v-if="overrideTarget" :class="MODAL_BACKDROP_CLASS" role="dialog" aria-modal="true" @click.self="closeOverride">
    <div :class="MODAL_PANEL_CLASS">
      <div class="flex items-start justify-between gap-3 border-b border-line pb-3">
        <div>
          <p class="text-xs font-semibold uppercase tracking-wide text-ink-muted">{{ OVERRIDE_TITLE }}</p>
          <h3 class="text-base font-bold text-ink">{{ overrideTarget.studentName }}</h3>
          <p class="text-sm text-ink-muted">
            {{ overrideTarget.subject.name }} · {{ activePeriodLabel }} · current {{ overrideTarget.currentGrade }}
          </p>
        </div>
        <button type="button" :class="CLOSE_BUTTON_CLASS" :aria-label="CLOSE_LABEL" @click="closeOverride">
          <X :size="16" aria-hidden="true" />
          {{ CLOSE_LABEL }}
        </button>
      </div>
      <div class="space-y-3 py-3">
        <p class="text-sm text-ink-muted">{{ OVERRIDE_HINT }}</p>
        <label class="block">
          <span :class="LABEL_CLASS">New grade (0–100)</span>
          <input v-model="overrideGrade" type="number" min="0" max="100" step="1" :class="INPUT_CLASS" />
        </label>
        <label class="block">
          <span :class="LABEL_CLASS">Reason</span>
          <textarea v-model="overrideReason" rows="3" :class="INPUT_CLASS" placeholder="Why is the grade corrected?"></textarea>
        </label>
        <p v-if="overrideErrorText" :class="ERROR_CLASS" role="alert">{{ overrideErrorText }}</p>
      </div>
      <div class="flex justify-end gap-2 border-t border-line pt-3">
        <button type="button" :class="CLOSE_BUTTON_CLASS" :disabled="isOverrideSaving" @click="closeOverride">{{ CANCEL_LABEL }}</button>
        <button type="button" :class="PRIMARY_BUTTON_CLASS" :disabled="isOverrideSaving" @click="submitOverride">
          {{ isOverrideSaving ? 'Saving…' : OVERRIDE_SAVE_LABEL }}
        </button>
      </div>
    </div>
  </div>

  <div v-if="isManageOpen" :class="MODAL_BACKDROP_CLASS" role="dialog" aria-modal="true" @click.self="closeManage">
    <div :class="MODAL_PANEL_CLASS">
      <div class="flex items-start justify-between gap-3 border-b border-line pb-3">
        <div>
          <p class="text-xs font-semibold uppercase tracking-wide text-ink-muted">{{ MANAGE_SUBJECTS_TITLE }}</p>
          <p class="text-sm text-ink-muted">Renaming and removing only affect this advisory section. Teacher gradebooks stay unchanged.</p>
        </div>
        <button type="button" :class="CLOSE_BUTTON_CLASS" :aria-label="CLOSE_LABEL" @click="closeManage">
          <X :size="16" aria-hidden="true" />
          {{ CLOSE_LABEL }}
        </button>
      </div>
      <div class="space-y-3 py-3">
        <p v-if="subjectErrorText" :class="ERROR_CLASS" role="alert">{{ subjectErrorText }}</p>
        <div v-for="subjectRow in subjectManageRows" :key="subjectRow.entryId" class="rounded-md border border-line p-3">
          <div class="flex flex-wrap items-end gap-2">
            <label class="min-w-48 flex-1">
              <span :class="LABEL_CLASS">{{ SUBJECT_NAME_LABEL }} · {{ subjectRow.code }}</span>
              <input v-model="renameDrafts[subjectRow.entryId]" type="text" :class="INPUT_CLASS" />
            </label>
            <button type="button" :class="CLOSE_BUTTON_CLASS" :disabled="isSubjectSaving" @click="submitRename(subjectRow)">
              {{ RENAME_BUTTON_LABEL }}
            </button>
            <button
              type="button"
              :class="pendingRemoveEntryId === subjectRow.entryId ? DANGER_BUTTON_CLASS : CLOSE_BUTTON_CLASS"
              :disabled="isSubjectSaving"
              @click="confirmRemove(subjectRow)"
            >
              {{ pendingRemoveEntryId === subjectRow.entryId ? REMOVE_CONFIRM_LABEL : REMOVE_LABEL }}
            </button>
          </div>
          <p v-if="subjectRow.isRenamed" class="mt-1 text-xs text-ink-muted">Original name: {{ subjectRow.originalName }}</p>
        </div>
      </div>
    </div>
  </div>

  <div v-if="selectedDetail" :class="MODAL_BACKDROP_CLASS" role="dialog" aria-modal="true" @click.self="closeStudent">
    <div :class="MODAL_PANEL_CLASS">
      <div class="flex items-start justify-between gap-3 border-b border-line pb-3">
        <div>
          <p class="text-xs font-semibold uppercase tracking-wide text-ink-muted">{{ DETAIL_TITLE }}</p>
          <h3 class="text-base font-bold text-ink">{{ selectedDetail.title }}</h3>
        </div>
        <button type="button" :class="CLOSE_BUTTON_CLASS" :aria-label="CLOSE_LABEL" @click="closeStudent">
          <X :size="16" aria-hidden="true" />
          {{ CLOSE_LABEL }}
        </button>
      </div>

      <div class="overflow-x-auto py-3">
        <table class="w-full border-collapse text-sm">
          <thead>
            <tr>
              <th :class="HEAD_CELL_CLASS">Subject</th>
              <th v-for="column in selectedDetail.columns" :key="column.key" :class="NUMBER_HEAD_CELL_CLASS">
                {{ column.label }}
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="detailRow in selectedDetail.rows" :key="detailRow.key">
              <td :class="CELL_CLASS">{{ detailRow.label }}</td>
              <td v-for="(value, valueIndex) in detailRow.values" :key="valueIndex" :class="NUMBER_CELL_CLASS">
                {{ value }}
              </td>
            </tr>
            <tr class="bg-accent-soft/40 font-semibold">
              <td :class="CELL_CLASS">{{ AVERAGE_LABEL }}</td>
              <td v-for="average in selectedDetail.averages" :key="average.key" :class="NUMBER_CELL_CLASS">
                {{ average.value }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <p class="text-sm text-ink-muted">{{ RANK_LABEL }}: {{ selectedDetail.rank }}</p>
    </div>
  </div>
</template>
