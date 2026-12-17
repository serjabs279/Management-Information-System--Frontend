<script setup>
import { computed, ref, watch } from 'vue'
import { onBeforeRouteLeave, useRoute, useRouter } from 'vue-router'
import { useToast } from 'vue-toastification'
import { ChevronDown, ChevronUp, Download, LockOpen, Plus, Printer, Redo2, Save, Send, Undo2 } from '@lucide/vue'
import BlankScoreList from '@/components/BlankScoreList.vue'
import ClassRecordHeader from '@/components/ClassRecordHeader.vue'
import QuarterHistoryList from '@/components/QuarterHistoryList.vue'
import QuarterStatusBanner from '@/components/QuarterStatusBanner.vue'
import ScoreGrid from '@/components/ScoreGrid.vue'
import ConfirmDialog from '@/components/modal/ConfirmDialog.vue'
import Modal from '@/components/modal/Modal.vue'
import ClassRecordActivityModalView from '@/views/ClassRecordActivityModalView.vue'
import ClassRecordReopenModalView from '@/views/ClassRecordReopenModalView.vue'
import TsekImportModalView from '@/views/TsekImportModalView.vue'
import ClassAnalyticsPanel from '@/components/ClassAnalyticsPanel.vue'
import { fetchClassRoster } from '@/services/classListService.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { deleteActivity, fetchClassRecord, saveReassessmentSettings, saveScores, submitQuarter } from '@/services/gradingService.js'
import { CLASS_REPORTS_ROUTE_NAME, MY_CLASSES_ROUTE_NAME } from '@/routeNames.js'
import { useAuthStore } from '@/stores/authStore.js'
import { buildClassHeaderItems, buildSubjectText } from '@/utils/classListDisplay.js'
import { buildClassListQuery, readClassListQuery } from '@/utils/classListSearch.js'
import { buildClassRecordPermissions } from '@/utils/classRecordAccess.js'
import {
  buildEmptyComponentText,
  buildGradeRows,
  buildHistoryRows,
  buildLeftRows,
  buildStatusInfo,
  filterGradeRows,
  GRADE_COLUMNS,
  groupActivityColumns,
} from '@/utils/classRecordDisplay.js'
import { buildClassRecordPrintHeaderItems, CLASS_RECORD_PRINT_PAGE_CLASS } from '@/utils/gradingPrint.js'
import { buildClassRecordCsvColumns, buildClassRecordCsvRows } from '@/utils/classRecordCsv.js'
import { buildCsvText, downloadCsvFile } from '@/utils/csvExport.js'
import {
  createScoreHistory,
  recordScoreHistory,
  redoScoreHistory,
  undoScoreHistory,
} from '@/utils/scoreHistory.js'
import {
  buildClassRecordQuery,
  buildQuarterOptions,
  listClassQuarters,
  pickQuarter,
  NO_QUARTERS_TEXT,
} from '@/utils/gradingQuarters.js'
import { findTransmutationOption } from '@/utils/transmutationDisplay.js'
import {
  buildCellStatus,
  buildReassessmentSettings,
  findReassessmentOption,
  REASSESSMENT_OPTIONS,
  REASSESSMENT_STATUS_LABELS,
} from '@/utils/reassessmentDisplay.js'
import {
  buildCellErrors,
  buildCellKey,
  buildScoreDraft,
  isScoreAboveHighest,
  listBlankScoreLines,
  listChangedScores,
} from '@/utils/scoreGrid.js'
import { toIdText, toRecordId } from '@/utils/sectionForm.js'
import SheetHeaderSkeleton from '@/components/SheetHeaderSkeleton.vue'
import SkeletonActionRow from '@/components/SkeletonActionRow.vue'
import SkeletonRegion from '@/components/SkeletonRegion.vue'
import SkeletonTable from '@/components/SkeletonTable.vue'
import { SKELETON_ALIGN_END, buildBlankSkeletonColumns } from '@/utils/skeletonLayout.js'

const HTTP_NOT_FOUND = 404
const HTTP_UNPROCESSABLE_ENTITY = 422
const VALID_QUARTERS = ['1', '2', '3', '4']
const PAGE_TITLE = 'Class record'
const TITLE_SEPARATOR = ' · '
const BACK_LABEL = 'Back to my classes'
const SKELETON_GRID_COLUMNS = buildBlankSkeletonColumns(7)
const SKELETON_GRID_ALIGN_BY_KEY = { 'column-6': SKELETON_ALIGN_END }
const NOT_FOUND_TEXT = 'This class does not exist.'
const FORBIDDEN_TEXT = 'You cannot open this class record.'
const UNSAVED_TEXT = 'Save or discard your score changes first.'
const NO_CHANGES_TEXT = 'No score changes to save.'
const INVALID_SCORES_TEXT = 'Fix the highlighted scores first.'
const LEAVE_CONFIRM_TEXT = 'Leave without saving your score changes?'
const SUBMIT_MESSAGE = 'Activities and scores lock until an admin or registrar reopens the quarter.'
const LOAD_FAILED_MESSAGE = 'Could not load the class record.'
const SAVE_FAILED_MESSAGE = 'Could not save the scores.'
const SUBMIT_FAILED_MESSAGE = 'Could not submit the quarter.'
const DELETE_FAILED_MESSAGE = 'Could not delete the activity.'
const SCORE_ERROR_KEY = /^scores\.(?<rowIndex>\d+)\.score$/
const FILTER_INPUT_ID = 'class-record-student-filter'
const FILTER_LABEL = 'Find student'
const FILTER_PLACEHOLDER = 'Name or LRN…'
const EMPTY_FILTER_TEXT = 'No student matches this search.'
const CSV_FILE_PREFIX = 'class-record'
const TRANSMUTATION_NOTE = 'Set for the school year, so every subject and report card uses the same table.'
const COUNT_SEPARATOR = ' of '
const SHOWING_PREFIX = 'Showing '
const REASSESSMENT_TITLE = 'Reassessment'
const REASSESSMENT_PANEL_ID = 'class-record-reassessment-panel'
const REASSESSMENT_SHOW_LABEL = 'Show'
const REASSESSMENT_HIDE_LABEL = 'Hide'
const REASSESSMENT_NOTE = 'A learner who did not reach the mastery score can take the component again. The server applies the policy to the quarterly grade.'
const REASSESSMENT_ENABLE_LABEL = 'Enable reassessment for this quarter'
const REASSESSMENT_POLICY_LABEL = 'Policy'
const REASSESSMENT_MASTERY_LABEL = 'Mastery threshold (%)'
const REASSESSMENT_INTERVENTION_LABEL = 'Intervention threshold (%)'
const REASSESSMENT_SAVE_LABEL = 'Save reassessment settings'
const REASSESSMENT_SCORES_SAVE_LABEL = 'Save reassessment scores'
const REASSESSMENT_ORIGINAL_LABEL = 'Original'
const REASSESSMENT_SETTINGS_SAVED_MESSAGE = 'Reassessment settings saved.'
const REASSESSMENT_SCORES_SAVED_MESSAGE = 'Reassessment scores saved.'
const REASSESSMENT_SAVE_FAILED_MESSAGE = 'Could not save the reassessment.'
const INTERVENTION_ADVICE_TEXT = 'Many learners are below the mastery score. Plan a reteach before the next assessment.'
const TSEK_BUTTON_LABEL = 'Import TSEK scores'
const REPORTS_BUTTON_LABEL = 'Reports & Print'
const ANALYTICS_TITLE = 'Class analytics'
const ANALYTICS_PANEL_ID = 'class-record-analytics-panel'
const TSEK_IMPORTED_FALLBACK_MESSAGE = 'TSEK scores imported.'
const SCORE_WARNING_TITLE = 'Score is too high'
const SCORE_WARNING_OK_LABEL = 'OK'
const STATUS_CHIP_CLASS = Object.freeze({
  normal: 'bg-page text-ink-muted',
  mastered: 'bg-success-soft text-success',
  eligible: 'bg-warning-soft text-warning',
  reassessed: 'bg-accent-soft text-accent',
})
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const BACK_LINK_CLASS =
  'text-sm font-semibold text-accent hover:underline focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1'

const route = useRoute()
const router = useRouter()
const toast = useToast()
const authStore = useAuthStore()

const classRecord = ref(null)
const quarter = ref('')
const scoreHistory = ref(null)
const studentFilter = ref('')
const serverCellErrors = ref({})
const isLoading = ref(false)
const isNotFound = ref(false)
const isForbidden = ref(false)
const isTrimester = ref(false)
const recordErrorText = ref('')
const isSavingScores = ref(false)
const isSubmitting = ref(false)
const isDeleting = ref(false)
const isSubmitOpen = ref(false)
const isActivityOpen = ref(false)
const isReopenOpen = ref(false)
const reassessmentForm = ref(buildReassessmentSettings(null))
const reassessmentDraft = ref({})
const isReassessmentOpen = ref(false)
const isSavingReassessment = ref(false)
const isAnalyticsOpen = ref(false)
const isTsekOpen = ref(false)
const scoreWarningText = ref('')
const scoreWarningKey = ref('')
const dismissedScoreWarning = ref('')
const editingActivity = ref(null)
const deletingActivity = ref(null)
const headerKey = ref(0)
let recordRequestId = 0
let isQuarterFromQuery = false

const classId = computed(() => toRecordId(route.params.classId))
const quarterNumber = computed(() => Number(quarter.value))
const permissions = computed(() => buildClassRecordPermissions(classRecord.value, authStore.user))
const activities = computed(() => classRecord.value?.activities ?? [])
const scoreDraft = computed(() => scoreHistory.value?.present ?? null)
const changedScores = computed(() => (scoreDraft.value ? listChangedScores(classRecord.value, scoreDraft.value) : []))
const hasUnsavedChanges = computed(() => changedScores.value.length > 0)
const cellErrors = computed(() => ({
  ...(scoreDraft.value ? buildCellErrors(classRecord.value, scoreDraft.value) : {}),
  ...serverCellErrors.value,
}))
const columnGroups = computed(() => groupActivityColumns(activities.value, classRecord.value?.weights))
const gradeRows = computed(() => buildGradeRows(classRecord.value, scoreDraft.value))
const filteredGradeRows = computed(() => filterGradeRows(gradeRows.value, studentFilter.value))
const showingText = computed(
  () => SHOWING_PREFIX + filteredGradeRows.value.length + COUNT_SEPARATOR + gradeRows.value.length,
)
const gridEmptyText = computed(() =>
  studentFilter.value.trim() === '' ? 'No students in this class yet.' : EMPTY_FILTER_TEXT,
)
const transmutationText = computed(() =>
  findTransmutationOption(classRecord.value?.transmutation?.policy).label,
)
const reassessmentSettings = computed(() => buildReassessmentSettings(classRecord.value?.reassessment))
const reassessableActivities = computed(() => activities.value.filter((activity) => activity.allows_reassessment))
const reassessmentRows = computed(() =>
  filteredGradeRows.value.map((gradeRow) => ({
    key: gradeRow.key,
    name: gradeRow.name,
    cells: reassessableActivities.value.map((activity) => {
      const cellKey = buildCellKey(gradeRow.studentId, activity.id)
      const originalText = String(gradeRow.scoreByActivityId[activity.id] ?? '')
      const reassessmentText = reassessmentDraft.value[cellKey] ?? ''
      return {
        key: cellKey,
        activityId: activity.id,
        activityTitle: activity.title,
        originalText,
        reassessmentText,
        statusLabel: REASSESSMENT_STATUS_LABELS[buildCellStatus(originalText, reassessmentText, activity, reassessmentSettings.value)],
      }
    }),
  })),
)
const reassessmentPolicyLabel = computed(() => findReassessmentOption(reassessmentSettings.value.policy).label)
const showsInterventionAdvice = computed(() => Boolean(classRecord.value?.reassessment?.is_intervention_advised))
const undoCount = computed(() => scoreHistory.value?.past.length ?? 0)
const redoCount = computed(() => scoreHistory.value?.future.length ?? 0)
const undoTitle = computed(() => `Undo score change (${undoCount.value} steps)`)
const redoTitle = computed(() => `Redo score change (${redoCount.value} steps)`)
const csvColumns = computed(() => buildClassRecordCsvColumns(columnGroups.value))
const csvRows = computed(() => buildClassRecordCsvRows(columnGroups.value, gradeRows.value))
const leftRows = computed(() => buildLeftRows(classRecord.value))
const statusInfo = computed(() => buildStatusInfo(classRecord.value))
const historyRows = computed(() => buildHistoryRows(classRecord.value?.history))
const emptyComponentText = computed(() => buildEmptyComponentText(classRecord.value?.components_without_activities))
const headerItems = computed(() => buildClassHeaderItems(classRecord.value?.class))
const printHeaderItems = computed(() => buildClassRecordPrintHeaderItems(classRecord.value, quarter.value))
const quarterOptions = computed(() =>
  buildQuarterOptions(classRecord.value?.quarters, classRecord.value?.class?.school_year?.term_type),
)
const sheetTitle = computed(
  () => `${PAGE_TITLE}${TITLE_SEPARATOR}${buildSubjectText(classRecord.value?.class?.subject)}`,
)
const blankLines = computed(() => listBlankScoreLines(classRecord.value, scoreDraft.value))
const submitTitle = computed(() => `Submit Quarter ${quarter.value}?`)
const deleteMessage = computed(() => `Delete ${deletingActivity.value?.title}? Its scores are deleted too.`)
const blockedText = computed(() => {
  if (isNotFound.value) return NOT_FOUND_TEXT
  if (isForbidden.value) return FORBIDDEN_TEXT
  if (isTrimester.value) return NO_QUARTERS_TEXT
  return recordErrorText.value
})
const backQuery = computed(() => buildClassListQuery(readClassListQuery(route.query)))
const reportQuery = computed(() => ({ ...route.query, quarter: quarter.value }))

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

function resetRecord() {
  classRecord.value = null
  scoreHistory.value = null
  studentFilter.value = ''
  serverCellErrors.value = {}
  quarter.value = ''
  recordErrorText.value = ''
  isNotFound.value = false
  isForbidden.value = false
  isTrimester.value = false
  closeScoreWarning()
  dismissedScoreWarning.value = ''
}

function applyLoadedRecord(loadedRecord) {
  classRecord.value = loadedRecord
  serverCellErrors.value = {}
  scoreHistory.value = permissions.value.canEdit ? createScoreHistory(buildScoreDraft(loadedRecord)) : null
  reassessmentForm.value = buildReassessmentSettings(loadedRecord?.reassessment)
  reassessmentDraft.value = buildReassessmentDraft(loadedRecord)
}

function buildReassessmentDraft(loadedRecord) {
  const draft = {}
  for (const studentRow of loadedRecord?.students ?? []) {
    for (const scoreEntry of studentRow.scores ?? []) {
      if (scoreEntry.reassessment_score === null || scoreEntry.reassessment_score === undefined) continue
      draft[buildCellKey(studentRow.student_id, scoreEntry.activity_id)] = String(scoreEntry.reassessment_score)
    }
  }
  return draft
}

function readLoadError(error) {
  const status = error.response?.status
  if (status === HTTP_NOT_FOUND) isNotFound.value = true
  if (status === HTTP_FORBIDDEN) isForbidden.value = true
  if (status === HTTP_UNPROCESSABLE_ENTITY) recordErrorText.value = error.response?.data?.message ?? LOAD_FAILED_MESSAGE
  if (!isNotFound.value) toastRequestError(error, LOAD_FAILED_MESSAGE)
}

async function loadClassRecord() {
  const requestId = ++recordRequestId
  isLoading.value = true
  try {
    const recordResponse = await fetchClassRecord({ classId: classId.value, quarter: quarterNumber.value })
    if (requestId !== recordRequestId) return
    isQuarterFromQuery = false
    applyLoadedRecord(recordResponse?.class_record ?? null)
  } catch (error) {
    if (requestId !== recordRequestId) return
    if (error.response?.status === HTTP_UNPROCESSABLE_ENTITY && isQuarterFromQuery) return await bootstrapFromRoster()
    readLoadError(error)
  } finally {
    if (requestId === recordRequestId) isLoading.value = false
  }
}

async function bootstrapFromRoster() {
  isQuarterFromQuery = false
  const requestId = ++recordRequestId
  isLoading.value = true
  try {
    const rosterResponse = await fetchClassRoster(classId.value)
    if (requestId !== recordRequestId) return
    const quarterNumbers = listClassQuarters(rosterResponse?.class)
    isTrimester.value = quarterNumbers.length === 0
    quarter.value = pickQuarter(quarterNumbers, toIdText(route.query.quarter))
  } catch (error) {
    if (requestId !== recordRequestId) return
    readLoadError(error)
    return
  } finally {
    if (requestId === recordRequestId) isLoading.value = false
  }
  if (quarter.value !== '') await loadClassRecord()
}

async function loadClassHeader() {
  recordRequestId += 1
  resetRecord()
  if (classId.value === null) {
    isNotFound.value = true
    return
  }
  const queryQuarter = toIdText(route.query.quarter)
  isQuarterFromQuery = VALID_QUARTERS.includes(queryQuarter)
  if (!isQuarterFromQuery) return await bootstrapFromRoster()
  quarter.value = queryQuarter
  await loadClassRecord()
}

function refuseWhenUnsaved() {
  if (!hasUnsavedChanges.value) return false
  toast.info(UNSAVED_TEXT)
  return true
}

function changeQuarter(nextQuarter) {
  if (refuseWhenUnsaved()) {
    headerKey.value += 1
    return
  }
  quarter.value = nextQuarter
  router.replace({ query: buildClassRecordQuery(readClassListQuery(route.query), nextQuarter) })
  loadClassRecord()
}

function clearServerCellError(cellKey) {
  if (!Object.hasOwn(serverCellErrors.value, cellKey)) return
  const remainingErrors = { ...serverCellErrors.value }
  delete remainingErrors[cellKey]
  serverCellErrors.value = remainingErrors
}

function findActivityByCellKey(cellKey) {
  const activityId = Number(String(cellKey).split(':')[1])
  return activities.value.find((activity) => activity.id === activityId) ?? null
}

function warnWhenScoreAboveHighest(activity, cellKey, scoreText) {
  if (!activity || !isScoreAboveHighest(scoreText, activity.highest_possible_score)) {
    dismissedScoreWarning.value = ''
    return
  }
  const warningKey = `${cellKey}:${String(scoreText).trim()}`
  if (warningKey === dismissedScoreWarning.value) return
  scoreWarningKey.value = warningKey
  scoreWarningText.value = `You entered ${String(scoreText).trim()} for ${activity.title}. The highest possible score is ${activity.highest_possible_score}. Enter ${activity.highest_possible_score} or less.`
}

function closeScoreWarning() {
  dismissedScoreWarning.value = scoreWarningKey.value
  scoreWarningText.value = ''
  scoreWarningKey.value = ''
}

function updateScore(scoreChange) {
  if (!scoreHistory.value) return
  warnWhenScoreAboveHighest(findActivityByCellKey(scoreChange.cellKey), scoreChange.cellKey, scoreChange.scoreText)
  const nextDraft = { ...scoreDraft.value, [scoreChange.cellKey]: scoreChange.scoreText }
  scoreHistory.value = recordScoreHistory(scoreHistory.value, nextDraft)
  clearServerCellError(scoreChange.cellKey)
}

function undoScore() {
  if (!scoreHistory.value) return
  scoreHistory.value = undoScoreHistory(scoreHistory.value)
  serverCellErrors.value = {}
}

function redoScore() {
  if (!scoreHistory.value) return
  scoreHistory.value = redoScoreHistory(scoreHistory.value)
  serverCellErrors.value = {}
}

function discardScoreChanges() {
  scoreHistory.value = createScoreHistory(buildScoreDraft(classRecord.value))
  serverCellErrors.value = {}
}

function mapServerScoreErrors(validationErrors, sentScores) {
  const mappedErrors = {}
  for (const [errorKey, errorMessages] of Object.entries(validationErrors ?? {})) {
    const sentScore = sentScores[Number(SCORE_ERROR_KEY.exec(errorKey)?.groups.rowIndex)]
    if (sentScore) mappedErrors[buildCellKey(sentScore.student_id, sentScore.activity_id)] = errorMessages[0]
  }
  return mappedErrors
}

function applySaveError(error, sentScores) {
  const validationErrors = error.response?.data?.errors
  if (error.response?.status === HTTP_UNPROCESSABLE_ENTITY && validationErrors) {
    serverCellErrors.value = mapServerScoreErrors(validationErrors, sentScores)
  }
  toastRequestError(error, SAVE_FAILED_MESSAGE)
}

async function saveClassScores() {
  if (isSavingScores.value) return
  if (!hasUnsavedChanges.value) {
    toast.info(NO_CHANGES_TEXT)
    return
  }
  if (Object.keys(buildCellErrors(classRecord.value, scoreDraft.value)).length > 0) {
    toast.error(INVALID_SCORES_TEXT)
    return
  }
  const sentScores = changedScores.value
  isSavingScores.value = true
  try {
    await saveScores({ classId: classId.value, quarter: quarterNumber.value }, { scores: sentScores })
    toast.success('Scores saved.')
    await loadClassRecord()
  } catch (error) {
    applySaveError(error, sentScores)
  } finally {
    isSavingScores.value = false
  }
}

function openAddActivity() {
  if (refuseWhenUnsaved()) return
  editingActivity.value = null
  isActivityOpen.value = true
}

function openEditActivity(activity) {
  if (refuseWhenUnsaved()) return
  editingActivity.value = activity
  isActivityOpen.value = true
}

function finishActivitySave() {
  isActivityOpen.value = false
  loadClassRecord()
}

function requestDelete(activity) {
  if (refuseWhenUnsaved()) return
  deletingActivity.value = activity
}

async function confirmDelete() {
  if (isDeleting.value) return
  isDeleting.value = true
  try {
    await deleteActivity({ classId: classId.value, quarter: quarterNumber.value, activityId: deletingActivity.value.id })
    toast.success('Activity deleted.')
    deletingActivity.value = null
    await loadClassRecord()
  } catch (error) {
    toastRequestError(error, DELETE_FAILED_MESSAGE)
  } finally {
    isDeleting.value = false
  }
}

function requestSubmit() {
  if (refuseWhenUnsaved()) return
  isSubmitOpen.value = true
}

async function confirmSubmit() {
  if (isSubmitting.value) return
  isSubmitting.value = true
  try {
    await submitQuarter({ classId: classId.value, quarter: quarterNumber.value })
    toast.success('Quarter submitted.')
    isSubmitOpen.value = false
    await loadClassRecord()
  } catch (error) {
    toastRequestError(error, SUBMIT_FAILED_MESSAGE)
  } finally {
    isSubmitting.value = false
  }
}

function finishReopen() {
  isReopenOpen.value = false
  loadClassRecord()
}

function printClassRecord() {
  window.print()
}

function finishTsekImport(response) {
  isTsekOpen.value = false
  if (response?.class_record) applyLoadedRecord(response.class_record)
  const summary = response?.tsek_import
  toast.success(
    summary
      ? `TSEK scores imported. ${summary.imported_count} scored, ${summary.blank_count} left blank.`
      : TSEK_IMPORTED_FALLBACK_MESSAGE,
  )
}


function exportClassRecordCsv() {
  if (!classRecord.value) return
  const fileName = `${CSV_FILE_PREFIX}-${classId.value}-Q${quarter.value}.csv`
  downloadCsvFile(fileName, buildCsvText(csvColumns.value, csvRows.value))
}

async function saveReassessment() {
  if (isSavingReassessment.value) return
  isSavingReassessment.value = true
  try {
    const quarterRef = { classId: classId.value, quarter: quarterNumber.value }
    const response = await saveReassessmentSettings(quarterRef, { ...reassessmentForm.value })
    applyLoadedRecord(response.class_record)
    toast.success(REASSESSMENT_SETTINGS_SAVED_MESSAGE)
  } catch (error) {
    toastRequestError(error, REASSESSMENT_SAVE_FAILED_MESSAGE)
  } finally {
    isSavingReassessment.value = false
  }
}

function buildReassessmentRowsToSave() {
  return gradeRows.value.flatMap((gradeRow) => listReassessmentRowsToSave(gradeRow))
}

function listReassessmentRowsToSave(gradeRow) {
  return reassessableActivities.value
    .map((activity) => ({
      cellText: String(reassessmentDraft.value[buildCellKey(gradeRow.studentId, activity.id)] ?? '').trim(),
      activityId: activity.id,
      studentId: gradeRow.studentId,
      originalScore: gradeRow.scoreByActivityId[activity.id] ?? null,
    }))
    .filter((row) => row.cellText !== '')
    .map((row) => ({ student_id: row.studentId, activity_id: row.activityId, score: row.originalScore, reassessment_score: Number(row.cellText) }))
}

async function saveReassessmentScores() {
  if (isSavingReassessment.value) return
  const rows = buildReassessmentRowsToSave()
  if (rows.length === 0) {
    toast.error(NO_CHANGES_TEXT)
    return
  }
  isSavingReassessment.value = true
  try {
    const quarterRef = { classId: classId.value, quarter: quarterNumber.value }
    const response = await saveScores(quarterRef, { scores: rows })
    applyLoadedRecord(response.class_record)
    toast.success(REASSESSMENT_SCORES_SAVED_MESSAGE)
  } catch (error) {
    toastRequestError(error, REASSESSMENT_SAVE_FAILED_MESSAGE)
  } finally {
    isSavingReassessment.value = false
  }
}

function updateReassessmentText(cellKey, cellText) {
  reassessmentDraft.value = { ...reassessmentDraft.value, [cellKey]: cellText }
  const activity = reassessableActivities.value.find((item) => item.id === Number(String(cellKey).split(':')[1])) ?? null
  warnWhenScoreAboveHighest(activity, cellKey, cellText)
}

onBeforeRouteLeave(() => {
  if (!hasUnsavedChanges.value) return true
  return window.confirm(LEAVE_CONFIRM_TEXT)
})

watch(classId, loadClassHeader, { immediate: true })
</script>

<template>
  <SkeletonRegion v-if="isLoading && !classRecord" class="flex flex-col gap-4">
    <SkeletonActionRow :action-count="3" />
    <div class="rounded-lg border border-line bg-surface p-4">
      <SheetHeaderSkeleton :field-count="4" />
      <SkeletonTable :columns="SKELETON_GRID_COLUMNS" :align-by-key="SKELETON_GRID_ALIGN_BY_KEY" cell-class="px-3 py-1.5" />
    </div>
  </SkeletonRegion>

  <section
    v-if="isNotFound || isForbidden || isTrimester || recordErrorText"
    class="rounded-lg border border-line bg-surface px-4 py-12 text-center"
  >
    <p class="text-sm font-bold text-ink">{{ blockedText }}</p>
    <RouterLink :to="{ name: MY_CLASSES_ROUTE_NAME, query: backQuery }" :class="[BACK_LINK_CLASS, 'mt-2 inline-block']">
      {{ BACK_LABEL }}
    </RouterLink>
  </section>

  <template v-if="classRecord">
    <div class="flex flex-wrap items-center justify-between gap-3 print:hidden">
      <RouterLink :to="{ name: MY_CLASSES_ROUTE_NAME, query: backQuery }" :class="BACK_LINK_CLASS">
        {{ BACK_LABEL }}
      </RouterLink>
      <div class="flex flex-wrap items-center gap-2">
        <button v-if="permissions.canEdit" type="button" :class="SECONDARY_BUTTON_CLASS" @click="openAddActivity">
          <Plus :size="16" aria-hidden="true" />
          Add activity
        </button>
        <button
          v-if="permissions.canEdit"
          type="button"
          :class="SECONDARY_BUTTON_CLASS"
          :disabled="undoCount === 0"
          :title="undoTitle"
          @click="undoScore"
        >
          <Undo2 :size="16" aria-hidden="true" />
          Undo
        </button>
        <button
          v-if="permissions.canEdit"
          type="button"
          :class="SECONDARY_BUTTON_CLASS"
          :disabled="redoCount === 0"
          :title="redoTitle"
          @click="redoScore"
        >
          <Redo2 :size="16" aria-hidden="true" />
          Redo
        </button>
        <button v-if="hasUnsavedChanges" type="button" :class="SECONDARY_BUTTON_CLASS" @click="discardScoreChanges">
          Discard
        </button>
        <button
          v-if="permissions.canEdit"
          type="button"
          :class="PRIMARY_BUTTON_CLASS"
          :disabled="isSavingScores"
          @click="saveClassScores"
        >
          <Save :size="16" aria-hidden="true" />
          {{ isSavingScores ? 'Saving…' : 'Save' }}
        </button>
        <button v-if="permissions.canSubmit" type="button" :class="SECONDARY_BUTTON_CLASS" @click="requestSubmit">
          <Send :size="16" aria-hidden="true" />
          Submit
        </button>
        <button v-if="permissions.canReopen" type="button" :class="SECONDARY_BUTTON_CLASS" @click="isReopenOpen = true">
          <LockOpen :size="16" aria-hidden="true" />
          Reopen
        </button>
        <RouterLink
          :to="{ name: CLASS_REPORTS_ROUTE_NAME, params: { classId }, query: reportQuery }"
          :class="SECONDARY_BUTTON_CLASS"
        >
          {{ REPORTS_BUTTON_LABEL }}
        </RouterLink>
        <button v-if="permissions.canEdit" type="button" :class="SECONDARY_BUTTON_CLASS" @click="isTsekOpen = true">
          {{ TSEK_BUTTON_LABEL }}
        </button>
        <button type="button" :class="SECONDARY_BUTTON_CLASS" @click="exportClassRecordCsv">
          <Download :size="16" aria-hidden="true" />
          Export CSV
        </button>
        <button type="button" :class="SECONDARY_BUTTON_CLASS" @click="printClassRecord">
          <Printer :size="16" aria-hidden="true" />
          Print
        </button>
      </div>
    </div>

    <section
      :class="[CLASS_RECORD_PRINT_PAGE_CLASS, 'rounded-lg border border-line bg-surface p-4 print:border-0 print:p-0']"
      :aria-busy="isLoading"
    >
      <ClassRecordHeader
        :key="headerKey"
        :title="sheetTitle"
        :items="headerItems"
        :print-items="printHeaderItems"
        :quarter-options="quarterOptions"
        :quarter="quarter"
        :is-quarter-disabled="isLoading"
        @update:quarter="changeQuarter"
      />
      <QuarterStatusBanner :status-info="statusInfo" :empty-component-text="emptyComponentText" />
      <section class="mb-4 rounded-lg border border-line bg-surface p-4 print:hidden">
        <h3 class="font-display text-base font-semibold text-ink">Transmutation</h3>
        <p class="mt-1 text-sm text-ink">
          <span class="font-semibold">{{ transmutationText }}</span>
        </p>
        <p class="mt-1 text-xs text-ink-muted">{{ TRANSMUTATION_NOTE }}</p>
      </section>
      <section class="mb-4 rounded-lg border border-line bg-surface print:hidden">
        <button
          type="button"
          class="flex w-full items-center justify-between gap-2 rounded-lg px-4 py-2 text-left focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1"
          :aria-expanded="isReassessmentOpen"
          :aria-controls="REASSESSMENT_PANEL_ID"
          @click="isReassessmentOpen = !isReassessmentOpen"
        >
          <span class="text-sm font-semibold" :class="isReassessmentOpen ? 'text-ink' : 'text-ink-muted'">{{ REASSESSMENT_TITLE }}</span>
          <span class="inline-flex items-center gap-1 text-xs font-semibold text-ink-muted">
            {{ isReassessmentOpen ? REASSESSMENT_HIDE_LABEL : REASSESSMENT_SHOW_LABEL }}
            <ChevronUp v-if="isReassessmentOpen" :size="16" aria-hidden="true" />
            <ChevronDown v-else :size="16" aria-hidden="true" />
          </span>
        </button>
        <div v-if="isReassessmentOpen" :id="REASSESSMENT_PANEL_ID" class="border-t border-line p-4">
        <p class="mt-1 text-sm text-ink">
          <span class="font-semibold">{{ reassessmentPolicyLabel }}</span>
          <span class="text-ink-muted"> · mastery {{ reassessmentSettings.mastery_threshold }}%</span>
        </p>
        <p class="mt-1 text-xs text-ink-muted">{{ REASSESSMENT_NOTE }}</p>
        <p v-if="showsInterventionAdvice" class="mt-2 text-xs font-semibold text-warning">{{ INTERVENTION_ADVICE_TEXT }}</p>
        <div v-if="permissions.canEdit" class="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label class="flex items-center gap-2 text-sm font-semibold text-ink">
            <input v-model="reassessmentForm.is_enabled" type="checkbox" class="h-4 w-4 rounded border-line" />
            {{ REASSESSMENT_ENABLE_LABEL }}
          </label>
          <label class="text-sm font-semibold text-ink">
            {{ REASSESSMENT_POLICY_LABEL }}
            <select v-model="reassessmentForm.policy" class="mt-1 w-full rounded-md border border-line bg-surface px-3 py-2 text-sm">
              <option v-for="option in REASSESSMENT_OPTIONS" :key="option.value" :value="option.value">{{ option.label }}</option>
            </select>
          </label>
          <label class="text-sm font-semibold text-ink">
            {{ REASSESSMENT_MASTERY_LABEL }}
            <input v-model.number="reassessmentForm.mastery_threshold" type="number" min="1" max="100" class="mt-1 w-full rounded-md border border-line bg-surface px-3 py-2 text-sm" />
          </label>
          <label class="text-sm font-semibold text-ink">
            {{ REASSESSMENT_INTERVENTION_LABEL }}
            <input v-model.number="reassessmentForm.intervention_threshold" type="number" min="1" max="100" class="mt-1 w-full rounded-md border border-line bg-surface px-3 py-2 text-sm" />
          </label>
        </div>
        <div v-if="permissions.canEdit" class="mt-3 flex flex-wrap gap-2">
          <button type="button" :class="PRIMARY_BUTTON_CLASS" :disabled="isSavingReassessment" @click="saveReassessment">
            {{ REASSESSMENT_SAVE_LABEL }}
          </button>
          <button
            v-if="reassessmentSettings.is_enabled && reassessableActivities.length > 0"
            type="button"
            :class="SECONDARY_BUTTON_CLASS"
            :disabled="isSavingReassessment"
            @click="saveReassessmentScores"
          >
            {{ REASSESSMENT_SCORES_SAVE_LABEL }}
          </button>
        </div>
        <div v-if="reassessmentSettings.is_enabled && reassessableActivities.length > 0" class="mt-4 overflow-x-auto">
          <table class="w-full text-left text-sm">
            <thead>
              <tr class="border-b border-line">
                <th scope="col" class="px-2 py-1.5 font-semibold text-ink">Student</th>
                <th v-for="activity in reassessableActivities" :key="activity.id" scope="col" class="px-2 py-1.5 text-center font-semibold text-ink">
                  {{ activity.title }}
                </th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="reassessmentRow in reassessmentRows" :key="reassessmentRow.key" class="border-b border-line">
                <th scope="row" class="px-2 py-1.5 text-left font-semibold text-ink">{{ reassessmentRow.name }}</th>
                <td v-for="cell in reassessmentRow.cells" :key="cell.key" class="px-2 py-1.5 text-center">
                  <span class="block text-xs text-ink-muted">{{ REASSESSMENT_ORIGINAL_LABEL }} {{ cell.originalText || '—' }}</span>
                  <input
                    type="text"
                    inputmode="decimal"
                    autocomplete="off"
                    :value="cell.reassessmentText"
                    :aria-label="`${reassessmentRow.name}, ${cell.activityTitle}, reassessment`"
                    class="mt-1 w-16 rounded-md border border-line bg-surface px-2 py-1 text-right text-sm tabular-nums text-ink"
                    @input="updateReassessmentText(cell.key, $event.target.value)"
                  />
                  <span class="mt-1 block text-xs font-semibold" :class="STATUS_CHIP_CLASS[cell.statusLabel.toLowerCase()] ?? STATUS_CHIP_CLASS.normal">
                    {{ cell.statusLabel }}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        </div>
      </section>
      <section class="mb-4 rounded-lg border border-line bg-surface print:hidden">
        <button
          type="button"
          class="flex w-full items-center justify-between gap-2 rounded-lg px-4 py-2 text-left focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1"
          :aria-expanded="isAnalyticsOpen"
          :aria-controls="ANALYTICS_PANEL_ID"
          @click="isAnalyticsOpen = !isAnalyticsOpen"
        >
          <span class="text-sm font-semibold" :class="isAnalyticsOpen ? 'text-ink' : 'text-ink-muted'">{{ ANALYTICS_TITLE }}</span>
          <span class="inline-flex items-center gap-1 text-xs font-semibold text-ink-muted">
            {{ isAnalyticsOpen ? REASSESSMENT_HIDE_LABEL : REASSESSMENT_SHOW_LABEL }}
            <ChevronUp v-if="isAnalyticsOpen" :size="16" aria-hidden="true" />
            <ChevronDown v-else :size="16" aria-hidden="true" />
          </span>
        </button>
        <div v-if="isAnalyticsOpen" :id="ANALYTICS_PANEL_ID" class="border-t border-line p-4">
          <ClassAnalyticsPanel :class-id="classId" :quarter="quarterNumber" :is-open="isAnalyticsOpen" />
        </div>
      </section>
      <div class="mb-3 flex flex-wrap items-end justify-between gap-3 print:hidden">
        <div>
          <label :for="FILTER_INPUT_ID" class="mb-1 block text-sm font-semibold text-ink">{{ FILTER_LABEL }}</label>
          <input
            :id="FILTER_INPUT_ID"
            v-model="studentFilter"
            type="search"
            :placeholder="FILTER_PLACEHOLDER"
            class="w-64 rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1"
          />
        </div>
        <p class="text-sm text-ink-muted">{{ showingText }}</p>
      </div>
      <ScoreGrid
        :column-groups="columnGroups"
        :grade-columns="GRADE_COLUMNS"
        :grade-rows="filteredGradeRows"
        :empty-text="gridEmptyText"
        :left-rows="leftRows"
        :score-draft="scoreDraft"
        :cell-errors="cellErrors"
        :can-edit="permissions.canEdit"
        @update:score="updateScore"
        @edit-activity="openEditActivity"
        @delete-activity="requestDelete"
      />
    </section>

    <QuarterHistoryList :rows="historyRows" />

    <ClassRecordActivityModalView
      :is-open="isActivityOpen"
      :class-id="classId"
      :quarter="quarterNumber"
      :activities="activities"
      :activity="editingActivity"
      @close="isActivityOpen = false"
      @saved="finishActivitySave"
    />
    <ClassRecordReopenModalView
      :is-open="isReopenOpen"
      :class-id="classId"
      :quarter="quarterNumber"
      @close="isReopenOpen = false"
      @reopened="finishReopen"
    />
    <ConfirmDialog
      :is-open="isSubmitOpen"
      :title="submitTitle"
      :message="SUBMIT_MESSAGE"
      confirm-label="Submit"
      :is-loading="isSubmitting"
      @confirm="confirmSubmit"
      @cancel="isSubmitOpen = false"
    >
      <BlankScoreList :lines="blankLines" />
    </ConfirmDialog>
    <ConfirmDialog
      :is-open="deletingActivity !== null"
      title="Delete activity?"
      :message="deleteMessage"
      confirm-label="Delete"
      is-destructive
      :is-loading="isDeleting"
      @confirm="confirmDelete"
      @cancel="deletingActivity = null"
    />
    <TsekImportModalView
      :is-open="isTsekOpen"
      :class-id="classId"
      :quarter="quarterNumber"
      @close="isTsekOpen = false"
      @imported="finishTsekImport"
    />
    <Modal :is-open="scoreWarningText !== ''" :title="SCORE_WARNING_TITLE" @close="closeScoreWarning">
      <p class="text-sm text-ink">{{ scoreWarningText }}</p>
      <template #footer>
        <button type="button" :class="PRIMARY_BUTTON_CLASS" @click="closeScoreWarning">
          {{ SCORE_WARNING_OK_LABEL }}
        </button>
      </template>
    </Modal>
  </template>
</template>
