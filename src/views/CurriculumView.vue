<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import { Copy, Plus } from '@lucide/vue'
import CompositeSubjectGroupModal from '@/components/CompositeSubjectGroupModal.vue'
import DataTable from '@/components/DataTable.vue'
import ConfirmDialog from '@/components/modal/ConfirmDialog.vue'
import CurriculumFilterBar from '@/components/CurriculumFilterBar.vue'
import CurriculumRowActions from '@/components/CurriculumRowActions.vue'
import CurriculumAddModalView from '@/views/CurriculumAddModalView.vue'
import CurriculumCopyModalView from '@/views/CurriculumCopyModalView.vue'
import { ADMIN_REGISTRAR_ROLES } from '@/routeRoles.js'
import {
  createCompositeGroup,
  deleteCompositeGroup,
  fetchCompositeGroups,
  fetchCurriculumEntries,
  removeCurriculumEntry,
  updateCompositeGroup,
  updateCurriculumEntrySortOrder,
} from '@/services/curriculumService.js'
import { fetchGradeLevels } from '@/services/gradeLevelService.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { fetchAllPrograms } from '@/services/programService.js'
import { fetchSchoolYears } from '@/services/schoolYearService.js'
import { useAuthStore } from '@/stores/authStore.js'
import { useSchoolYearStore } from '@/stores/schoolYearStore.js'
import {
  applyCurriculumGradeLevelChange,
  applyCurriculumProgramChange,
  applyCurriculumSchoolYearChange,
  applyCurriculumTermChange,
  buildCurriculumAddRule,
  buildCurriculumGroupFields,
  clearNonShsFields,
  clearUnfitTermNumber,
  createCurriculumFilters,
  isShsGradeLevel,
  listCurriculumGradeLevels,
  listCurriculumPrograms,
} from '@/utils/curriculumForm.js'
import {
  buildCompositeGroupPayload,
  buildCompositeGroupRows,
  buildCompositeScope,
  listCompositeEntryOptions,
} from '@/utils/compositeGroupDisplay.js'
import { CURRICULUM_COLUMNS, buildRemoveEntryMessage } from '@/utils/curriculumDisplay.js'
import { buildMoveDownUpdates, buildMoveUpUpdates, isFirstEntry, isLastEntry } from '@/utils/curriculumOrder.js'
import { findGroupTotalHours } from '@/utils/curriculumTotals.js'
import { findGradeLevel, toRecordId } from '@/utils/sectionForm.js'
import { pickDefaultSchoolYearId } from '@/utils/sectionSearch.js'
import { formatWeeklyHours, getSubjectTypeLabel } from '@/utils/subjectDisplay.js'
import { buildTermLabel } from '@/utils/termDisplay.js'
import { getTermNumberOptions } from '@/utils/termForm.js'

const CURRICULUM_ROW_KEY = 'id'
const GROUP_LABEL_SEPARATOR = ' · '
const MIN_YEARS_TO_COPY = 2
const REMOVE_TITLE = 'Remove subject'
const REMOVE_CONFIRM_LABEL = 'Remove'
const NO_SCHOOL_YEAR_TEXT = 'Add a school year first.'
const CHOOSE_GRADE_LEVEL_TEXT = 'Choose a grade level.'
const CHOOSE_STRAND_TERM_TEXT = 'Choose a strand and term.'
const EMPTY_GROUP_TEXT = 'No subjects in this group yet.'
const OPTIONS_FAILED_TEXT = 'The filters could not be loaded. Reload the page to try again.'
const INACTIVE_STRAND_HINT = 'This strand is inactive.'

const OPTIONS_FAILED_MESSAGE = 'Could not load school years, grade levels or strands.'
const LOAD_FAILED_MESSAGE = 'Could not load the curriculum.'
const REMOVE_SUCCESS_MESSAGE = 'Subject removed from the curriculum.'
const REMOVE_FAILED_MESSAGE = 'Could not remove the subject.'
const REORDER_FAILED_MESSAGE = 'Could not reorder the subjects.'
const GROUPS_LOAD_FAILED_MESSAGE = 'Could not load composite groups.'
const GROUP_SAVE_FAILED_MESSAGE = 'Could not save the composite group.'
const GROUP_SAVE_SUCCESS_MESSAGE = 'Composite group saved.'
const GROUP_REMOVE_FAILED_MESSAGE = 'Could not remove the composite group.'
const GROUP_REMOVE_SUCCESS_MESSAGE = 'Composite group removed.'
const REMOVE_GROUP_TITLE = 'Remove composite group'
const REMOVE_GROUP_CONFIRM_LABEL = 'Remove'
const COMPOSITE_TITLE = 'Composite subjects'
const COMPOSITE_HINT = 'Group two or more subjects into one fused subject, for example MAPEH = Music & Arts + PE & Health.'
const ADD_GROUP_LABEL = 'Add composite group'
const EMPTY_GROUPS_TEXT = 'No composite groups for this school year and grade level yet.'
const LOADING_GROUPS_TEXT = 'Loading composite groups…'

const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const schoolYears = ref([])
const gradeLevels = ref([])
const programs = ref([])
const isOptionsLoading = ref(true)
const areOptionsLoaded = ref(false)
const isSchoolYearFilterReady = ref(false)
const filters = ref(createCurriculumFilters())
const entries = ref([])
const groupTotals = ref([])
const isListLoading = ref(false)
const isAddOpen = ref(false)
const isCopyOpen = ref(false)
const compositeGroups = ref([])
const compositeEntries = ref([])
const isGroupsLoading = ref(false)
const isGroupModalOpen = ref(false)
const editingGroup = ref(null)
const isSavingGroup = ref(false)
const groupServerErrorText = ref('')
const removingGroup = ref(null)
const isRemovingGroup = ref(false)
const removingEntry = ref(null)
const isRemoving = ref(false)
const isMoving = ref(false)
let listRequestId = 0
let groupsRequestId = 0

const toast = useToast()
const authStore = useAuthStore()
const schoolYearStore = useSchoolYearStore()

const canEdit = computed(() => authStore.hasAnyRole(ADMIN_REGISTRAR_ROLES))
const selectedSchoolYear = computed(
  () => schoolYears.value.find((schoolYear) => schoolYear.id === toRecordId(filters.value.schoolYearId)) ?? null,
)
const selectedGradeLevel = computed(() => findGradeLevel(gradeLevels.value, filters.value.gradeLevelId))
const selectedProgram = computed(
  () => programs.value.find((program) => program.id === toRecordId(filters.value.programId)) ?? null,
)
const isShs = computed(() => isShsGradeLevel(selectedGradeLevel.value))
const termOptions = computed(() => getTermNumberOptions(selectedSchoolYear.value?.term_type))
const groupFields = computed(() => buildCurriculumGroupFields(filters.value, selectedGradeLevel.value))
const isGroupComplete = computed(() => groupFields.value !== null)
const addRule = computed(() => {
  if (!isGroupComplete.value) return null
  return buildCurriculumAddRule(groupFields.value, entries.value)
})
const totalHoursText = computed(() => findGroupTotalHours(groupTotals.value, groupFields.value))
const groupLabel = computed(() => {
  const termLabel = buildTermLabel(selectedSchoolYear.value?.term_type, groupFields.value?.term_number)
  const labelParts = [selectedGradeLevel.value?.name, selectedProgram.value?.code, termLabel]
  return labelParts.filter((labelPart) => Boolean(labelPart)).join(GROUP_LABEL_SEPARATOR)
})
const isStrandInactive = computed(() => isShs.value && selectedProgram.value?.is_active === false)
const canCopy = computed(
  () => areOptionsLoaded.value && filters.value.schoolYearId !== '' && schoolYears.value.length >= MIN_YEARS_TO_COPY,
)
const canAdd = computed(() => isGroupComplete.value && !isStrandInactive.value)
const isRemoveConfirmOpen = computed(() => removingEntry.value !== null)
const removeMessage = computed(() => buildRemoveEntryMessage(removingEntry.value))
const compositeScope = computed(() =>
  buildCompositeScope(
    toRecordId(filters.value.schoolYearId),
    toRecordId(filters.value.gradeLevelId),
    isShs.value ? toRecordId(filters.value.programId) : null,
    isShs.value,
  ),
)
const isCompositeScopeReady = computed(() => compositeScope.value !== null)
const compositeScopeKey = computed(() => (compositeScope.value === null ? '' : JSON.stringify(compositeScope.value)))
const compositeGroupRows = computed(() => buildCompositeGroupRows(compositeGroups.value))
const compositeEntryOptions = computed(() =>
  listCompositeEntryOptions(compositeEntries.value, compositeGroups.value, editingGroup.value?.id ?? null),
)
const isRemoveGroupConfirmOpen = computed(() => removingGroup.value !== null)
const removeGroupMessage = computed(() =>
  removingGroup.value
    ? `Remove ${removingGroup.value.label}? Its component subjects stay in the curriculum and become separate subjects again.`
    : '',
)
const emptyText = computed(() => {
  if (!isOptionsLoading.value && !areOptionsLoaded.value) return OPTIONS_FAILED_TEXT
  if (areOptionsLoaded.value && schoolYears.value.length === 0) return NO_SCHOOL_YEAR_TEXT
  if (selectedGradeLevel.value === null) return CHOOSE_GRADE_LEVEL_TEXT
  if (!isGroupComplete.value) return CHOOSE_STRAND_TERM_TEXT
  return EMPTY_GROUP_TEXT
})

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadOptions() {
  try {
    const [schoolYearResponse, gradeLevelResponse, programResponse] = await Promise.all([
      fetchSchoolYears(),
      fetchGradeLevels(),
      fetchAllPrograms(),
    ])
    schoolYears.value = schoolYearResponse?.school_years ?? []
    gradeLevels.value = listCurriculumGradeLevels(gradeLevelResponse?.grade_levels)
    programs.value = listCurriculumPrograms(programResponse?.programs)
    areOptionsLoaded.value = true
  } catch (error) {
    toastRequestError(error, OPTIONS_FAILED_MESSAGE)
  } finally {
    isOptionsLoading.value = false
  }
}

async function loadCompositeGroups() {
  const requestId = ++groupsRequestId
  if (compositeScope.value === null) {
    compositeGroups.value = []
    compositeEntries.value = []
    isGroupsLoading.value = false
    return
  }
  isGroupsLoading.value = true
  try {
    const [groupsResponse, entriesResponse] = await Promise.all([
      fetchCompositeGroups(compositeScope.value),
      fetchCurriculumEntries(compositeScope.value),
    ])
    if (requestId !== groupsRequestId) return
    compositeGroups.value = groupsResponse?.composite_groups ?? []
    compositeEntries.value = entriesResponse?.curriculum_entries ?? []
  } catch (error) {
    if (requestId !== groupsRequestId) return
    compositeGroups.value = []
    compositeEntries.value = []
    toastRequestError(error, GROUPS_LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === groupsRequestId) isGroupsLoading.value = false
  }
}

function readFirstError(error, fallbackMessage) {
  const validationErrors = error.response?.data?.errors ?? {}
  const firstErrors = Object.values(validationErrors)[0]
  return firstErrors?.[0] ?? error.response?.data?.message ?? fallbackMessage
}

function openAddGroup() {
  if (!canEdit.value || compositeScope.value === null) return
  editingGroup.value = null
  groupServerErrorText.value = ''
  isGroupModalOpen.value = true
}

function openEditGroup(groupRow) {
  const group = compositeGroups.value.find((candidate) => candidate.id === groupRow.id) ?? null
  if (!group || !canEdit.value) return
  editingGroup.value = group
  groupServerErrorText.value = ''
  isGroupModalOpen.value = true
}

function closeGroupModal() {
  if (isSavingGroup.value) return
  isGroupModalOpen.value = false
  editingGroup.value = null
  groupServerErrorText.value = ''
}

async function saveGroupGroup(draft) {
  if (isSavingGroup.value || compositeScope.value === null) return
  isSavingGroup.value = true
  groupServerErrorText.value = ''
  try {
    const payload = buildCompositeGroupPayload(compositeScope.value, draft)
    if (editingGroup.value) {
      await updateCompositeGroup(editingGroup.value.id, payload)
    } else {
      await createCompositeGroup(payload)
    }
    toast.success(GROUP_SAVE_SUCCESS_MESSAGE)
    isGroupModalOpen.value = false
    editingGroup.value = null
    await loadCompositeGroups()
  } catch (error) {
    const status = error.response?.status
    if (status !== HTTP_UNAUTHORIZED && status !== HTTP_FORBIDDEN) {
      groupServerErrorText.value = readFirstError(error, GROUP_SAVE_FAILED_MESSAGE)
    }
  } finally {
    isSavingGroup.value = false
  }
}

function requestRemoveGroup(groupRow) {
  const group = compositeGroups.value.find((candidate) => candidate.id === groupRow.id) ?? null
  if (group) removingGroup.value = group
}

function cancelRemoveGroup() {
  if (isRemovingGroup.value) return
  removingGroup.value = null
}

async function confirmRemoveGroup() {
  if (isRemovingGroup.value || !removingGroup.value) return
  isRemovingGroup.value = true
  try {
    await deleteCompositeGroup(removingGroup.value.id)
    toast.success(GROUP_REMOVE_SUCCESS_MESSAGE)
    await loadCompositeGroups()
  } catch (error) {
    toastRequestError(error, GROUP_REMOVE_FAILED_MESSAGE)
  } finally {
    isRemovingGroup.value = false
    removingGroup.value = null
  }
}

async function loadEntries() {
  const requestId = ++listRequestId
  if (groupFields.value === null) {
    entries.value = []
    groupTotals.value = []
    isListLoading.value = false
    return
  }
  isListLoading.value = true
  try {
    const listResponse = await fetchCurriculumEntries(groupFields.value)
    if (requestId !== listRequestId) return
    entries.value = listResponse?.curriculum_entries ?? []
    groupTotals.value = listResponse?.group_totals ?? []
  } catch (error) {
    if (requestId !== listRequestId) return
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === listRequestId) isListLoading.value = false
  }
}

function initSchoolYearFilter() {
  // MainTopBar mounts first and starts the active-year load, so "not loading" means the store holds the answer
  if (isSchoolYearFilterReady.value || !areOptionsLoaded.value || schoolYearStore.isActiveSchoolYearLoading) return
  const defaultSchoolYearId = pickDefaultSchoolYearId(schoolYears.value, schoolYearStore.activeSchoolYear)
  filters.value = applyCurriculumSchoolYearChange(filters.value, defaultSchoolYearId)
  isSchoolYearFilterReady.value = true
  loadEntries()
}

function changeSchoolYear(nextSchoolYearId) {
  filters.value = applyCurriculumSchoolYearChange(filters.value, nextSchoolYearId)
  filters.value = clearUnfitTermNumber(filters.value, selectedSchoolYear.value)
  loadEntries()
}

function changeGradeLevel(nextGradeLevelId) {
  filters.value = applyCurriculumGradeLevelChange(filters.value, nextGradeLevelId)
  filters.value = clearNonShsFields(filters.value, selectedGradeLevel.value)
  loadEntries()
}

function changeProgram(nextProgramId) {
  filters.value = applyCurriculumProgramChange(filters.value, nextProgramId)
  loadEntries()
}

function changeTerm(nextTermNumber) {
  filters.value = applyCurriculumTermChange(filters.value, nextTermNumber)
  loadEntries()
}

function openAdd() {
  if (!canAdd.value) return
  isAddOpen.value = true
}

function closeAdd() {
  isAddOpen.value = false
}

function handleAdded() {
  isAddOpen.value = false
  loadEntries()
}

function openCopy() {
  if (!canCopy.value) return
  isCopyOpen.value = true
}

function closeCopy() {
  isCopyOpen.value = false
}

function handleCopied() {
  loadEntries()
}

function requestRemove(entry) {
  removingEntry.value = entry
}

function cancelRemove() {
  if (isRemoving.value) return
  removingEntry.value = null
}

async function confirmRemove() {
  if (isRemoving.value || !removingEntry.value) return
  isRemoving.value = true
  try {
    await removeCurriculumEntry(removingEntry.value.id)
    toast.success(REMOVE_SUCCESS_MESSAGE)
  } catch (error) {
    toastRequestError(error, REMOVE_FAILED_MESSAGE)
  } finally {
    isRemoving.value = false
    removingEntry.value = null
    loadEntries()
  }
}

// the updates are sequential on purpose: the API has no bulk reorder, a failed second call is repaired by the reload
async function applySortOrderUpdates(sortOrderUpdates) {
  if (isMoving.value || sortOrderUpdates.length === 0) return
  isMoving.value = true
  try {
    for (const sortOrderUpdate of sortOrderUpdates) {
      await updateCurriculumEntrySortOrder(sortOrderUpdate.id, sortOrderUpdate.sort_order)
    }
  } catch (error) {
    toastRequestError(error, REORDER_FAILED_MESSAGE)
  } finally {
    isMoving.value = false
    loadEntries()
  }
}

function moveEntryUp(entry) {
  return applySortOrderUpdates(buildMoveUpUpdates(entries.value, entry.id))
}

function moveEntryDown(entry) {
  return applySortOrderUpdates(buildMoveDownUpdates(entries.value, entry.id))
}

watch([areOptionsLoaded, () => schoolYearStore.isActiveSchoolYearLoading], initSchoolYearFilter)
watch(compositeScopeKey, loadCompositeGroups)
onMounted(loadOptions)
</script>

<template>
  <section class="rounded-lg border border-line bg-surface">
    <div class="flex flex-col gap-3 border-b border-line px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div class="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h2 class="text-sm font-bold text-ink">Curriculum</h2>
        <span v-if="groupLabel" class="text-sm text-ink-muted">{{ groupLabel }}</span>
        <span v-if="isGroupComplete" class="text-sm font-semibold tabular-nums text-ink">
          Total weekly hours: {{ totalHoursText }}
        </span>
      </div>
      <div v-if="canEdit" class="flex flex-wrap items-center gap-2">
        <span v-if="isStrandInactive" class="text-xs text-ink-muted">{{ INACTIVE_STRAND_HINT }}</span>
        <button type="button" :class="SECONDARY_BUTTON_CLASS" class="text-ink" :disabled="!canCopy" @click="openCopy">
          <Copy :size="16" aria-hidden="true" />
          Copy from previous year
        </button>
        <button type="button" :class="PRIMARY_BUTTON_CLASS" :disabled="!canAdd" @click="openAdd">
          <Plus :size="16" aria-hidden="true" />
          Add subjects
        </button>
      </div>
    </div>
    <CurriculumFilterBar
      :school-year-id="filters.schoolYearId"
      :grade-level-id="filters.gradeLevelId"
      :program-id="filters.programId"
      :term-number="filters.termNumber"
      :school-years="schoolYears"
      :grade-levels="gradeLevels"
      :programs="programs"
      :term-options="termOptions"
      :is-shs="isShs"
      :is-disabled="!areOptionsLoaded"
      @update:school-year-id="changeSchoolYear"
      @update:grade-level-id="changeGradeLevel"
      @update:program-id="changeProgram"
      @update:term-number="changeTerm"
    />
    <section v-if="isCompositeScopeReady" class="border-b border-line px-4 py-3">
      <div class="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 class="text-sm font-bold text-ink">{{ COMPOSITE_TITLE }}</h3>
          <p class="text-sm text-ink-muted">{{ COMPOSITE_HINT }}</p>
        </div>
        <button
          v-if="canEdit"
          type="button"
          :class="[SECONDARY_BUTTON_CLASS, 'text-ink']"
          :disabled="isGroupsLoading"
          @click="openAddGroup"
        >
          <Plus :size="16" aria-hidden="true" />
          {{ ADD_GROUP_LABEL }}
        </button>
      </div>
      <p v-if="isGroupsLoading" class="mt-3 text-sm text-ink-muted">{{ LOADING_GROUPS_TEXT }}</p>
      <p v-else-if="compositeGroupRows.length === 0" class="mt-3 text-sm text-ink-muted">{{ EMPTY_GROUPS_TEXT }}</p>
      <ul v-else class="mt-3 space-y-2">
        <li
          v-for="groupRow in compositeGroupRows"
          :key="groupRow.id"
          class="flex flex-wrap items-center justify-between gap-2 rounded-md border border-line px-3 py-2 text-sm"
        >
          <div>
            <span class="font-semibold text-ink">{{ groupRow.label }}</span>
            <span class="text-ink-muted"> = {{ groupRow.componentsText }}</span>
          </div>
          <div v-if="canEdit" class="flex gap-2">
            <button type="button" :class="[SECONDARY_BUTTON_CLASS, 'text-ink']" @click="openEditGroup(groupRow)">Edit</button>
            <button type="button" :class="[SECONDARY_BUTTON_CLASS, 'text-danger']" @click="requestRemoveGroup(groupRow)">Remove</button>
          </div>
        </li>
      </ul>
    </section>
    <DataTable
      :columns="CURRICULUM_COLUMNS"
      :rows="entries"
      :row-key="CURRICULUM_ROW_KEY"
      :empty-text="emptyText"
      :is-loading="isListLoading || isOptionsLoading"
    >
      <template #cell-position="{ row }">
        <span class="tabular-nums">{{ entries.indexOf(row) + 1 }}</span>
      </template>
      <template #cell-code="{ row }">
        <span class="font-mono text-xs font-semibold">{{ row.subject.code }}</span>
      </template>
      <template #cell-name="{ row }">
        <span class="block max-w-60 truncate" :title="row.subject.name">{{ row.subject.name }}</span>
      </template>
      <template #cell-type="{ row }">
        <span class="whitespace-nowrap">{{ getSubjectTypeLabel(row.subject.type) }}</span>
      </template>
      <template #cell-weekly_hours="{ row }">
        <span class="tabular-nums">{{ formatWeeklyHours(row.subject.weekly_hours) }}</span>
      </template>
      <template v-if="canEdit" #actions="{ row }">
        <CurriculumRowActions
          :entry="row"
          :is-first="isFirstEntry(entries, row.id)"
          :is-last="isLastEntry(entries, row.id)"
          :is-disabled="isMoving"
          @move-up="moveEntryUp(row)"
          @move-down="moveEntryDown(row)"
          @remove="requestRemove(row)"
        />
      </template>
    </DataTable>
  </section>

  <CurriculumAddModalView
    v-if="canEdit"
    :is-open="isAddOpen"
    :grade-level="selectedGradeLevel"
    :add-rule="addRule"
    :group-label="groupLabel"
    @close="closeAdd"
    @added="handleAdded"
    @changed="loadEntries"
  />

  <CurriculumCopyModalView
    v-if="canEdit"
    :is-open="isCopyOpen"
    :school-years="schoolYears"
    :target-school-year-id="filters.schoolYearId"
    @close="closeCopy"
    @copied="handleCopied"
  />

  <CompositeSubjectGroupModal
    v-if="canEdit"
    :is-open="isGroupModalOpen"
    :group="editingGroup"
    :entry-options="compositeEntryOptions"
    :is-saving="isSavingGroup"
    :server-error-text="groupServerErrorText"
    @close="closeGroupModal"
    @save="saveGroupGroup"
  />

  <ConfirmDialog
    v-if="canEdit"
    :is-open="isRemoveGroupConfirmOpen"
    :title="REMOVE_GROUP_TITLE"
    :message="removeGroupMessage"
    :confirm-label="REMOVE_GROUP_CONFIRM_LABEL"
    is-destructive
    :is-loading="isRemovingGroup"
    @confirm="confirmRemoveGroup"
    @cancel="cancelRemoveGroup"
  />

  <ConfirmDialog
    v-if="canEdit"
    :is-open="isRemoveConfirmOpen"
    :title="REMOVE_TITLE"
    :message="removeMessage"
    :confirm-label="REMOVE_CONFIRM_LABEL"
    is-destructive
    :is-loading="isRemoving"
    @confirm="confirmRemove"
    @cancel="cancelRemove"
  />
</template>
