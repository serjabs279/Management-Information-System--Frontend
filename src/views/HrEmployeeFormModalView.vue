<script setup>
import { computed, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import HrEmployeeEmploymentFields from '@/components/HrEmployeeEmploymentFields.vue'
import HrEmployeeGovernmentIdFields from '@/components/HrEmployeeGovernmentIdFields.vue'
import HrEmployeePersonalFields from '@/components/HrEmployeePersonalFields.vue'
import Modal from '@/components/modal/Modal.vue'
import { fetchAllDepartments } from '@/services/departmentService.js'
import { createHrEmployee, updateHrEmployee } from '@/services/hrEmployeeService.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { fetchAllPositions } from '@/services/positionService.js'
import { getManilaTodayIso } from '@/utils/attendanceDisplay.js'
import {
  buildFormFromHrEmployee,
  buildHrEmployeePayload,
  createEmptyHrEmployeeForm,
  findHrEmployeeFormErrors,
} from '@/utils/hrEmployeeForm.js'

const FORM_ID = 'hr-employee-form'
const ADD_TITLE = 'Add employee'
const EDIT_TITLE = 'Edit employee'
const HTTP_UNPROCESSABLE_ENTITY = 422
const HTTP_NOT_FOUND = 404
const ACTIVE_STATUS = 'active'

const OPTIONS_FAILED_MESSAGE = 'Could not load the departments and positions.'
const SAVE_FAILED_MESSAGE = 'Could not save the employee.'
const INVALID_FIELDS_MESSAGE = 'Check the highlighted fields.'
const CREATE_SUCCESS_MESSAGE = 'Employee added.'
const UPDATE_SUCCESS_MESSAGE = 'Employee updated.'

const SECTION_TITLE_CLASS = 'text-sm font-bold text-ink'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  isOpen: { type: Boolean, required: true },
  employee: { type: Object, default: null },
})

const emit = defineEmits(['close', 'saved'])

const formValues = ref(createEmptyHrEmployeeForm())
const fieldErrors = ref({})
const departments = ref([])
const positions = ref([])
const isSaving = ref(false)
let optionsRequestId = 0

const toast = useToast()

const isCreating = computed(() => props.employee === null)
const formTitle = computed(() => (isCreating.value ? ADD_TITLE : EDIT_TITLE))
const departmentOptions = computed(() => {
  const activeChoices = departments.value.map((department) => ({ value: String(department.id), label: department.name }))
  return appendOwnChoice(activeChoices, toChoice(props.employee?.department?.id, props.employee?.department?.name))
})
const positionOptions = computed(() => {
  const activeChoices = positions.value.map((position) => ({ value: String(position.id), label: position.title }))
  return appendOwnChoice(activeChoices, toChoice(props.employee?.position?.id, props.employee?.position?.title))
})

function toChoice(recordId, recordLabel) {
  return recordId === undefined ? null : { value: String(recordId), label: recordLabel }
}

// the record's own inactive department or position stays selectable
function appendOwnChoice(activeChoices, ownChoice) {
  if (ownChoice === null || activeChoices.some((choice) => choice.value === ownChoice.value)) return activeChoices
  return [...activeChoices, ownChoice]
}

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadOptions() {
  const requestId = ++optionsRequestId
  try {
    const [departmentResponse, positionResponse] = await Promise.all([
      fetchAllDepartments({ status: ACTIVE_STATUS }),
      fetchAllPositions({ status: ACTIVE_STATUS }),
    ])
    if (requestId !== optionsRequestId) return
    departments.value = departmentResponse?.departments ?? []
    positions.value = positionResponse?.positions ?? []
  } catch (error) {
    if (requestId === optionsRequestId) toastRequestError(error, OPTIONS_FAILED_MESSAGE)
  }
}

function resetModal() {
  formValues.value = buildFormFromHrEmployee(props.employee)
  fieldErrors.value = {}
  isSaving.value = false
  loadOptions()
}

function closeModal() {
  if (isSaving.value) return
  emit('close')
}

function submitEmployeeForm() {
  const employeePayload = buildHrEmployeePayload(formValues.value, isCreating.value)
  if (!isCreating.value) return updateHrEmployee(props.employee.id, employeePayload)
  return createHrEmployee(employeePayload)
}

function applySaveError(error) {
  const status = error.response?.status
  const validationErrors = error.response?.data?.errors
  if (status === HTTP_UNPROCESSABLE_ENTITY && validationErrors) fieldErrors.value = validationErrors
  toastRequestError(error, SAVE_FAILED_MESSAGE)
  const isRowRefusal = status === HTTP_NOT_FOUND || (status === HTTP_UNPROCESSABLE_ENTITY && !validationErrors)
  if (!isRowRefusal) return
  // the employee changed or vanished elsewhere: refresh the page behind the modal
  emit('saved', null)
  emit('close')
}

async function saveEmployee() {
  if (isSaving.value) return
  fieldErrors.value = findHrEmployeeFormErrors(formValues.value, getManilaTodayIso(new Date()))
  if (Object.keys(fieldErrors.value).length > 0) {
    toast.error(INVALID_FIELDS_MESSAGE)
    return
  }
  const wasCreating = isCreating.value
  isSaving.value = true
  try {
    const saveResponse = await submitEmployeeForm()
    toast.success(wasCreating ? CREATE_SUCCESS_MESSAGE : UPDATE_SUCCESS_MESSAGE)
    emit('saved', saveResponse?.employee ?? null)
  } catch (error) {
    applySaveError(error)
  } finally {
    isSaving.value = false
  }
}

watch(
  () => props.isOpen,
  (isNowOpen) => {
    if (isNowOpen) resetModal()
  },
)
</script>

<template>
  <Modal :is-open="isOpen" :title="formTitle" size="lg" @close="closeModal">
    <form :id="FORM_ID" novalidate class="space-y-6" @submit.prevent="saveEmployee">
      <section class="space-y-3">
        <h3 :class="SECTION_TITLE_CLASS">Personal</h3>
        <HrEmployeePersonalFields v-model="formValues" :field-errors="fieldErrors" :is-disabled="isSaving" />
      </section>
      <section class="space-y-3">
        <h3 :class="SECTION_TITLE_CLASS">Employment</h3>
        <HrEmployeeEmploymentFields
          v-model="formValues"
          :field-errors="fieldErrors"
          :department-options="departmentOptions"
          :position-options="positionOptions"
          :is-creating="isCreating"
          :is-disabled="isSaving"
        />
      </section>
      <section class="space-y-3">
        <h3 :class="SECTION_TITLE_CLASS">Government IDs</h3>
        <HrEmployeeGovernmentIdFields
          v-model="formValues"
          :field-errors="fieldErrors"
          :is-creating="isCreating"
          :is-disabled="isSaving"
        />
      </section>
    </form>
    <template #footer>
      <button type="button" :class="SECONDARY_BUTTON_CLASS" class="text-ink" :disabled="isSaving" @click="closeModal">
        Cancel
      </button>
      <button type="submit" :form="FORM_ID" :class="PRIMARY_BUTTON_CLASS" :disabled="isSaving">
        {{ isSaving ? 'Saving…' : 'Save' }}
      </button>
    </template>
  </Modal>
</template>
