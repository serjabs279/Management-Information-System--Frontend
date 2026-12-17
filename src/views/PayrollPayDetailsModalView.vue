<script setup>
import { ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import HrEmployeePayFields from '@/components/HrEmployeePayFields.vue'
import Modal from '@/components/modal/Modal.vue'
import { fetchHrEmployee, updateHrEmployeePayDetails } from '@/services/hrEmployeeService.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import {
  buildFormFromHrEmployee,
  buildHrEmployeePayPayload,
  createEmptyHrEmployeeForm,
  findHrEmployeePayErrors,
} from '@/utils/hrEmployeeForm.js'

const FORM_ID = 'payroll-pay-details-form'
const MODAL_TITLE = 'Change pay details'
const HTTP_UNPROCESSABLE_ENTITY = 422
const HTTP_NOT_FOUND = 404

const LOAD_FAILED_MESSAGE = 'Could not load the employee pay details.'
const SAVE_FAILED_MESSAGE = 'Could not save the pay details.'
const INVALID_FIELDS_MESSAGE = 'Check the highlighted fields.'
const SUCCESS_MESSAGE = 'Pay details saved.'

const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  isOpen: { type: Boolean, required: true },
  employeeId: { type: Number, default: null },
})

const emit = defineEmits(['close', 'saved'])

const formValues = ref(createEmptyHrEmployeeForm())
const fieldErrors = ref({})
const isLoading = ref(false)
const isSaving = ref(false)
const toast = useToast()

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadEmployeeForm() {
  if (props.employeeId === null) return
  isLoading.value = true
  try {
    const response = await fetchHrEmployee(props.employeeId)
    formValues.value = buildFormFromHrEmployee(response?.employee ?? null)
    fieldErrors.value = {}
  } catch (error) {
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    isLoading.value = false
  }
}

function closeModal() {
  if (isSaving.value) return
  emit('close')
}

function applySaveError(error) {
  const status = error.response?.status
  const validationErrors = error.response?.data?.errors
  if (status === HTTP_UNPROCESSABLE_ENTITY && validationErrors) fieldErrors.value = validationErrors
  toastRequestError(error, SAVE_FAILED_MESSAGE)
  if (status === HTTP_NOT_FOUND) emit('close')
}

async function savePayDetails() {
  if (isSaving.value) return
  fieldErrors.value = findHrEmployeePayErrors(formValues.value)
  if (Object.keys(fieldErrors.value).length > 0) {
    toast.error(INVALID_FIELDS_MESSAGE)
    return
  }
  isSaving.value = true
  try {
    await updateHrEmployeePayDetails(props.employeeId, buildHrEmployeePayPayload(formValues.value))
    toast.success(SUCCESS_MESSAGE)
    emit('saved')
  } catch (error) {
    applySaveError(error)
  } finally {
    isSaving.value = false
  }
}

watch(
  () => props.isOpen,
  (isNowOpen) => {
    if (isNowOpen) loadEmployeeForm()
  },
)
</script>

<template>
  <Modal :is-open="isOpen" :title="MODAL_TITLE" size="lg" @close="closeModal">
    <form :id="FORM_ID" novalidate class="space-y-4" @submit.prevent="savePayDetails">
      <p v-if="isLoading" class="text-sm text-ink-muted">Loading…</p>
      <HrEmployeePayFields
        v-else
        v-model="formValues"
        :field-errors="fieldErrors"
        :is-creating="false"
        :is-disabled="isSaving"
      />
    </form>
    <template #footer>
      <button type="button" :class="SECONDARY_BUTTON_CLASS" class="text-ink" :disabled="isSaving" @click="closeModal">Cancel</button>
      <button type="submit" :form="FORM_ID" :class="PRIMARY_BUTTON_CLASS" :disabled="isSaving || isLoading">
        {{ isSaving ? 'Saving…' : 'Save' }}
      </button>
    </template>
  </Modal>
</template>
