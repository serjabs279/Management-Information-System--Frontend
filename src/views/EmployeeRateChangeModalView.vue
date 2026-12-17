<script setup>
import { computed, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import EmployeeRateHistoryList from '@/components/EmployeeRateHistoryList.vue'
import RateChangeFormFields from '@/components/RateChangeFormFields.vue'
import Modal from '@/components/modal/Modal.vue'
import { createRateChange, fetchRateChanges } from '@/services/employeeRateService.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { getManilaTodayIso } from '@/utils/attendanceDisplay.js'
import { PAY_BASIS_OPTIONS, formatEmployeeName, getOptionLabel } from '@/utils/hrEmployeeDisplay.js'
import { buildRateChangePayload, createRateChangeForm, findRateChangeErrors } from '@/utils/rateChangeForm.js'

const FORM_ID = 'employee-rate-change-form'
const MODAL_TITLE = 'Change rate'
const HTTP_UNPROCESSABLE_ENTITY = 422
const HTTP_NOT_FOUND = 404
const PAY_BASIS_HINT = 'Set the pay basis in Payroll engine > Employee pay.'
const NOT_SET_LABEL = 'Not set'

const LOAD_FAILED_MESSAGE = 'Could not load the rate history.'
const SAVE_FAILED_MESSAGE = 'Could not record the rate change.'
const INVALID_FIELDS_MESSAGE = 'Check the highlighted fields.'
const SUCCESS_MESSAGE = 'Rate change recorded.'

const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  isOpen: { type: Boolean, required: true },
  employee: { type: Object, default: null },
})

const emit = defineEmits(['close', 'saved'])

const rateChanges = ref([])
const formValues = ref(createRateChangeForm(''))
const fieldErrors = ref({})
const isLoading = ref(false)
const isSaving = ref(false)
let historyRequestId = 0

const toast = useToast()

const payBasisLabel = computed(() => {
  const basisLabel = getOptionLabel(PAY_BASIS_OPTIONS, props.employee?.pay_basis)
  return props.employee?.pay_basis ? basisLabel : NOT_SET_LABEL
})
const latestEffectiveDate = computed(() => rateChanges.value[0]?.effective_date ?? null)

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadHistory() {
  const requestId = ++historyRequestId
  isLoading.value = true
  try {
    const historyResponse = await fetchRateChanges(props.employee.id)
    if (requestId !== historyRequestId) return
    rateChanges.value = historyResponse?.rate_changes ?? []
  } catch (error) {
    if (requestId !== historyRequestId) return
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === historyRequestId) isLoading.value = false
  }
}

function resetModal() {
  formValues.value = createRateChangeForm(getManilaTodayIso(new Date()))
  fieldErrors.value = {}
  rateChanges.value = []
  isSaving.value = false
  loadHistory()
}

function closeModal() {
  if (isSaving.value) return
  emit('close')
}

function applySaveError(error) {
  const status = error.response?.status
  const validationErrors = error.response?.data?.errors
  const payBasisErrors = validationErrors?.pay_basis
  if (status === HTTP_UNPROCESSABLE_ENTITY && payBasisErrors) {
    toast.error(`${payBasisErrors[0]} ${PAY_BASIS_HINT}`)
    return
  }
  if (status === HTTP_UNPROCESSABLE_ENTITY && validationErrors) fieldErrors.value = validationErrors
  toastRequestError(error, SAVE_FAILED_MESSAGE)
  const isRowRefusal = status === HTTP_NOT_FOUND || (status === HTTP_UNPROCESSABLE_ENTITY && !validationErrors)
  if (!isRowRefusal) return
  // the employee changed elsewhere: refresh the page behind the modal
  emit('saved')
  emit('close')
}

async function saveRateChange() {
  if (isSaving.value) return
  fieldErrors.value = findRateChangeErrors(formValues.value, latestEffectiveDate.value)
  if (Object.keys(fieldErrors.value).length > 0) {
    toast.error(INVALID_FIELDS_MESSAGE)
    return
  }
  isSaving.value = true
  try {
    await createRateChange(props.employee.id, buildRateChangePayload(formValues.value))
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
    if (isNowOpen) resetModal()
  },
)
</script>

<template>
  <Modal :is-open="isOpen" :title="MODAL_TITLE" size="lg" @close="closeModal">
    <div class="space-y-4">
      <p class="text-sm font-semibold text-ink">{{ formatEmployeeName(employee) }}</p>
      <EmployeeRateHistoryList :rate-changes="rateChanges" />
      <form :id="FORM_ID" novalidate class="space-y-4" @submit.prevent="saveRateChange">
        <RateChangeFormFields
          v-model="formValues"
          :field-errors="fieldErrors"
          :pay-basis-label="payBasisLabel"
          :is-disabled="isSaving"
        />
      </form>
    </div>
    <template #footer>
      <button type="button" :class="SECONDARY_BUTTON_CLASS" class="text-ink" :disabled="isSaving" @click="closeModal">
        Cancel
      </button>
      <button type="submit" :form="FORM_ID" :class="PRIMARY_BUTTON_CLASS" :disabled="isSaving || isLoading">
        {{ isSaving ? 'Saving…' : 'Save' }}
      </button>
    </template>
  </Modal>
</template>
