<script setup>
import { computed, onMounted, ref } from 'vue'
import { useToast } from 'vue-toastification'
import { Plus } from '@lucide/vue'
import ConfirmDialog from '@/components/modal/ConfirmDialog.vue'
import Modal from '@/components/modal/Modal.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import {
  createPayrollHoliday,
  deletePayrollHoliday,
  fetchPayrollHolidays,
  updatePayrollHoliday,
} from '@/services/payrollAttendanceService.js'
import { getManilaTodayIso } from '@/utils/attendanceDisplay.js'
import {
  HOLIDAY_TYPE_OPTIONS,
  buildHolidayFormFromHoliday,
  buildHolidayPayload,
  formatLongDate,
  getHolidayTypeLabel,
  validateHolidayForm,
} from '@/utils/payrollAttendanceDisplay.js'

const SECTION_TITLE = 'Payroll holidays'
const SECTION_HINT = 'Regular and special non-working holidays set the premium rates for attendance and payroll runs.'
const ADD_LABEL = 'Add holiday'
const EDIT_LABEL = 'Edit'
const DELETE_LABEL = 'Delete'
const SAVE_LABEL = 'Save holiday'
const EMPTY_TEXT = 'No payroll holidays for this year yet.'
const LOAD_FAILED_MESSAGE = 'Could not load payroll holidays.'
const SAVE_FAILED_MESSAGE = 'Could not save the holiday.'
const DELETE_FAILED_MESSAGE = 'Could not delete the holiday.'
const SAVE_SUCCESS_MESSAGE = 'Holiday saved.'
const DELETE_SUCCESS_MESSAGE = 'Holiday deleted.'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const INPUT_CLASS =
  'rounded-md border border-line bg-surface px-3 py-1.5 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus'

const toast = useToast()
const holidays = ref([])
const selectedYear = ref(getManilaTodayIso(new Date()).slice(0, 4))
const isLoading = ref(false)
const isSaving = ref(false)
const isDeleting = ref(false)
const isFormOpen = ref(false)
const editingHolidayId = ref(null)
const form = ref(buildHolidayFormFromHoliday(null))
const formErrorText = ref('')
const deletingHoliday = ref(null)
let requestId = 0

const baseYear = new Date().getFullYear()
const yearOptions = [baseYear - 1, baseYear, baseYear + 1]
const isDeleteOpen = computed(() => deletingHoliday.value !== null)
const deleteMessage = computed(() => `Delete ${deletingHoliday.value?.name ?? 'this holiday'} on ${formatLongDate(deletingHoliday.value?.date)}?`)
const modalTitle = computed(() => (editingHolidayId.value ? 'Edit holiday' : 'Add holiday'))

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadHolidays() {
  const currentRequestId = ++requestId
  isLoading.value = true
  try {
    const response = await fetchPayrollHolidays({ year: selectedYear.value })
    if (currentRequestId !== requestId) return
    holidays.value = response?.holidays ?? []
  } catch (error) {
    if (currentRequestId !== requestId) return
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (currentRequestId === requestId) isLoading.value = false
  }
}

function openCreate() {
  editingHolidayId.value = null
  form.value = buildHolidayFormFromHoliday(null)
  formErrorText.value = ''
  isFormOpen.value = true
}

function openEdit(holiday) {
  editingHolidayId.value = holiday.id
  form.value = buildHolidayFormFromHoliday(holiday)
  formErrorText.value = ''
  isFormOpen.value = true
}

function closeForm() {
  if (isSaving.value) return
  isFormOpen.value = false
}

async function saveHoliday() {
  if (isSaving.value) return
  const errorMessage = validateHolidayForm(form.value)
  if (errorMessage) {
    formErrorText.value = errorMessage
    return
  }
  isSaving.value = true
  formErrorText.value = ''
  try {
    const payload = buildHolidayPayload(form.value)
    if (editingHolidayId.value) {
      await updatePayrollHoliday(editingHolidayId.value, payload)
    } else {
      await createPayrollHoliday(payload)
    }
    toast.success(SAVE_SUCCESS_MESSAGE)
    isFormOpen.value = false
    await loadHolidays()
  } catch (error) {
    const errors = error.response?.data?.errors ?? {}
    formErrorText.value = errors.date?.[0] ?? errors.name?.[0] ?? errors.type?.[0] ?? error.response?.data?.message ?? SAVE_FAILED_MESSAGE
  } finally {
    isSaving.value = false
  }
}

function requestDelete(holiday) {
  deletingHoliday.value = holiday
}

function cancelDelete() {
  if (isDeleting.value) return
  deletingHoliday.value = null
}

async function confirmDelete() {
  if (isDeleting.value || !deletingHoliday.value) return
  isDeleting.value = true
  try {
    await deletePayrollHoliday(deletingHoliday.value.id)
    toast.success(DELETE_SUCCESS_MESSAGE)
    deletingHoliday.value = null
    await loadHolidays()
  } catch (error) {
    toastRequestError(error, DELETE_FAILED_MESSAGE)
  } finally {
    isDeleting.value = false
  }
}

onMounted(loadHolidays)
</script>

<template>
  <div class="space-y-4">
    <section class="rounded-lg border border-line bg-surface">
      <div class="flex flex-wrap items-end justify-between gap-3 border-b border-line px-4 py-3">
        <div>
          <h2 class="text-sm font-bold text-ink">{{ SECTION_TITLE }}</h2>
          <p class="text-sm text-ink-muted">{{ SECTION_HINT }}</p>
        </div>
        <div class="flex flex-wrap items-end gap-2">
          <label class="text-sm font-semibold text-ink">
            Year
            <select v-model="selectedYear" :class="[INPUT_CLASS, 'ml-2']" @change="loadHolidays">
              <option v-for="year in yearOptions" :key="year" :value="String(year)">{{ year }}</option>
            </select>
          </label>
          <button type="button" :class="PRIMARY_BUTTON_CLASS" @click="openCreate">
            <Plus :size="16" aria-hidden="true" />
            {{ ADD_LABEL }}
          </button>
        </div>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-left text-sm">
          <thead class="border-b border-line text-xs uppercase tracking-wide text-ink-muted">
            <tr>
              <th class="px-4 py-2 font-semibold">Date</th>
              <th class="px-4 py-2 font-semibold">Name</th>
              <th class="px-4 py-2 font-semibold">Type</th>
              <th class="px-4 py-2 text-right font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="isLoading">
              <td colspan="4" class="px-4 py-6 text-center text-ink-muted">Loading holidays…</td>
            </tr>
            <tr v-else-if="holidays.length === 0">
              <td colspan="4" class="px-4 py-6 text-center text-ink-muted">{{ EMPTY_TEXT }}</td>
            </tr>
            <template v-else>
              <tr v-for="holiday in holidays" :key="holiday.id" class="border-b border-line last:border-b-0">
                <td class="whitespace-nowrap px-4 py-2 font-semibold text-ink">{{ formatLongDate(holiday.date) }}</td>
                <td class="px-4 py-2 text-ink">{{ holiday.name }}</td>
                <td class="px-4 py-2 text-ink-muted">{{ getHolidayTypeLabel(holiday.type) }}</td>
                <td class="px-4 py-2">
                  <div class="flex justify-end gap-2">
                    <button type="button" :class="[SECONDARY_BUTTON_CLASS, 'text-ink']" @click="openEdit(holiday)">{{ EDIT_LABEL }}</button>
                    <button type="button" :class="[SECONDARY_BUTTON_CLASS, 'text-danger']" @click="requestDelete(holiday)">{{ DELETE_LABEL }}</button>
                  </div>
                </td>
              </tr>
            </template>
          </tbody>
        </table>
      </div>
    </section>

    <Modal :is-open="isFormOpen" :title="modalTitle" @close="closeForm">
      <div class="space-y-3">
        <label class="block text-sm font-semibold text-ink">
          Date
          <input v-model="form.date" type="date" :class="[INPUT_CLASS, 'mt-1 block w-full']" />
        </label>
        <label class="block text-sm font-semibold text-ink">
          Name
          <input v-model="form.name" type="text" maxlength="120" :class="[INPUT_CLASS, 'mt-1 block w-full']" />
        </label>
        <label class="block text-sm font-semibold text-ink">
          Type
          <select v-model="form.type" :class="[INPUT_CLASS, 'mt-1 block w-full']">
            <option v-for="option in HOLIDAY_TYPE_OPTIONS" :key="option.value" :value="option.value">{{ option.label }}</option>
          </select>
        </label>
        <p v-if="formErrorText" class="text-sm font-semibold text-danger" role="alert">{{ formErrorText }}</p>
      </div>
      <template #footer>
        <button type="button" :class="[SECONDARY_BUTTON_CLASS, 'text-ink']" :disabled="isSaving" @click="closeForm">Cancel</button>
        <button type="button" :class="PRIMARY_BUTTON_CLASS" :disabled="isSaving" @click="saveHoliday">{{ isSaving ? 'Saving…' : SAVE_LABEL }}</button>
      </template>
    </Modal>

    <ConfirmDialog
      :is-open="isDeleteOpen"
      title="Delete holiday"
      :message="deleteMessage"
      confirm-label="Delete"
      is-destructive
      :is-loading="isDeleting"
      @confirm="confirmDelete"
      @cancel="cancelDelete"
    />
  </div>
</template>
