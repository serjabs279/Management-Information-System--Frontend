<script setup>
import { computed, onMounted, ref } from 'vue'
import { useToast } from 'vue-toastification'
import HrEmployeeDetailFields from '@/components/HrEmployeeDetailFields.vue'
import EmployeeLoansPanelView from '@/views/EmployeeLoansPanelView.vue'
import EmployeePaySchedulePanelView from '@/views/EmployeePaySchedulePanelView.vue'
import EmployeeRateChangeModalView from '@/views/EmployeeRateChangeModalView.vue'
import EmployeeRecurringItemsPanelView from '@/views/EmployeeRecurringItemsPanelView.vue'
import EmployeeSensitiveFieldsPanelView from '@/views/EmployeeSensitiveFieldsPanelView.vue'
import PayrollPayDetailsModalView from '@/views/PayrollPayDetailsModalView.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { fetchAllHrEmployees, fetchHrEmployee } from '@/services/hrEmployeeService.js'
import { buildEmployeeOptionLabel, buildPayRows, isSeparatedEmployee } from '@/utils/hrEmployeeDisplay.js'
import { BANK_ACCOUNT_KEYS } from '@/utils/sensitiveFieldDisplay.js'

const SECTION_TITLE = 'Employee pay'
const EMPLOYEE_LABEL = 'Employee'
const NO_EMPLOYEE_TEXT = 'No employee found.'
const LOAD_EMPLOYEES_FAILED_MESSAGE = 'Could not load the employees.'
const LOAD_EMPLOYEE_FAILED_MESSAGE = 'Could not load the employee pay details.'

const INPUT_CLASS =
  'rounded-md border border-line bg-surface px-3 py-1.5 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const toast = useToast()

const employees = ref([])
const selectedEmployeeId = ref('')
const employee = ref(null)
const isLoadingEmployees = ref(false)
const isLoadingEmployee = ref(false)
const isPayDetailsOpen = ref(false)
const isRateOpen = ref(false)
let employeeRequestId = 0

const employeeOptions = computed(() =>
  employees.value.map((row) => ({ value: String(row.id), label: buildEmployeeOptionLabel(row) })),
)
const payRows = computed(() => (employee.value ? buildPayRows(employee.value) : []))
const isSeparated = computed(() => isSeparatedEmployee(employee.value))

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadEmployees() {
  isLoadingEmployees.value = true
  try {
    const response = await fetchAllHrEmployees({})
    employees.value = response?.employees ?? []
    if (selectedEmployeeId.value === '' && employees.value.length > 0) {
      selectedEmployeeId.value = String(employees.value[0].id)
      loadEmployee()
    }
  } catch (error) {
    toastRequestError(error, LOAD_EMPLOYEES_FAILED_MESSAGE)
  } finally {
    isLoadingEmployees.value = false
  }
}

async function loadEmployee() {
  if (selectedEmployeeId.value === '') return
  const requestId = ++employeeRequestId
  isLoadingEmployee.value = true
  try {
    const response = await fetchHrEmployee(Number(selectedEmployeeId.value))
    if (requestId !== employeeRequestId) return
    employee.value = response?.employee ?? null
  } catch (error) {
    if (requestId !== employeeRequestId) return
    employee.value = null
    toastRequestError(error, LOAD_EMPLOYEE_FAILED_MESSAGE)
  } finally {
    if (requestId === employeeRequestId) isLoadingEmployee.value = false
  }
}

function handleSaved() {
  isPayDetailsOpen.value = false
  isRateOpen.value = false
  loadEmployee()
}

onMounted(loadEmployees)
</script>

<template>
  <div class="space-y-4">
    <section class="rounded-lg border border-line">
      <div class="border-b border-line px-4 py-3">
        <h2 class="text-sm font-bold text-ink">{{ SECTION_TITLE }}</h2>
      </div>
      <div class="space-y-4 px-4 py-3">
        <label class="block max-w-md text-sm font-semibold text-ink">
          {{ EMPLOYEE_LABEL }}
          <select
            v-model="selectedEmployeeId"
            :class="[INPUT_CLASS, 'mt-1 block w-full']"
            :disabled="isLoadingEmployees || isLoadingEmployee"
            @change="loadEmployee"
          >
            <option v-if="employeeOptions.length === 0" value="">{{ isLoadingEmployees ? 'Loading employees…' : NO_EMPLOYEE_TEXT }}</option>
            <option v-for="option in employeeOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
          </select>
        </label>

        <template v-if="employee">
          <div class="flex flex-wrap justify-end gap-2">
            <button v-if="!isSeparated" type="button" :class="SECONDARY_BUTTON_CLASS" @click="isPayDetailsOpen = true">
              Change pay details
            </button>
            <button v-if="!isSeparated" type="button" :class="SECONDARY_BUTTON_CLASS" @click="isRateOpen = true">
              Change rate
            </button>
          </div>
          <HrEmployeeDetailFields :rows="payRows" />
          <EmployeeSensitiveFieldsPanelView :employee="employee" :field-keys="BANK_ACCOUNT_KEYS" />
          <EmployeePaySchedulePanelView :key="`schedule-${employee.id}`" :employee-id="employee.id" :is-read-only="isSeparated" />
          <EmployeeRecurringItemsPanelView :key="`recurring-${employee.id}`" class="rounded-lg border border-line" :employee-id="employee.id" :is-read-only="isSeparated" />
          <EmployeeLoansPanelView :key="`loans-${employee.id}`" class="rounded-lg border border-line" :employee-id="employee.id" :is-read-only="isSeparated" />
        </template>
      </div>
    </section>

    <PayrollPayDetailsModalView :is-open="isPayDetailsOpen" :employee-id="employee?.id ?? null" @close="isPayDetailsOpen = false" @saved="handleSaved" />
    <EmployeeRateChangeModalView :is-open="isRateOpen" :employee="employee" @close="isRateOpen = false" @saved="handleSaved" />
  </div>
</template>
