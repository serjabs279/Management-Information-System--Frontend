<script setup>
import { onMounted, ref } from 'vue'
import { useToast } from 'vue-toastification'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { fetchPayrollSettings, updatePayrollSettings } from '@/services/payrollRunService.js'
import {
  STATUTORY_PAY_MODE_OPTIONS,
  STATUTORY_PAY_MODE_SPLIT,
  buildPayrollSettingsPayload,
  validateGraceMinutes,
  validateLateReductionFactor,
  validateNetPayFloor,
} from '@/utils/payrollRunDisplay.js'

const SECTION_TITLE = 'Pay rules'
const SETTINGS_LABEL = 'Net pay floor (₱)'
const SETTINGS_HINT = 'Loan amortizations are reduced or deferred so net pay stays at or above this amount.'
const LATE_FACTOR_LABEL = 'Late deduction factor (0–1)'
const LATE_FACTOR_HINT = '0.20 keeps 20% of the late minute rate; 1 is a full deduction.'
const GRACE_MINUTES_LABEL = 'Grace minutes'
const GRACE_MINUTES_HINT = 'Late minutes start after the shift start plus this grace time.'
const STATUTORY_MODE_LABEL = 'Statutory deductions (semi-monthly)'
const STATUTORY_MODE_HINT = 'SSS, PhilHealth and Pag-IBIG are split into 2 pays, or paid whole on one cut-off.'
const SETTINGS_SAVE_LABEL = 'Save settings'
const LOAD_SETTINGS_FAILED_MESSAGE = 'Could not load payroll settings.'
const SETTINGS_SAVE_SUCCESS_MESSAGE = 'Payroll settings saved.'
const SETTINGS_SAVE_FAILED_MESSAGE = 'Could not save payroll settings.'

const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const INPUT_CLASS =
  'rounded-md border border-line bg-surface px-3 py-1.5 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus'

const toast = useToast()

const netPayFloorInput = ref('0.00')
const lateReductionFactorInput = ref('0.20')
const graceMinutesInput = ref('5')
const statutoryPayModeInput = ref(STATUTORY_PAY_MODE_SPLIT)
const isSettingsLoading = ref(false)
const isSettingsSaving = ref(false)
const settingsErrorText = ref('')

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

function applyLoadedSettings(savedSettings) {
  netPayFloorInput.value = savedSettings.net_pay_floor ?? '0.00'
  lateReductionFactorInput.value = savedSettings.late_reduction_factor ?? '0.20'
  graceMinutesInput.value = String(savedSettings.grace_minutes ?? 5)
  statutoryPayModeInput.value = savedSettings.statutory_pay_mode ?? STATUTORY_PAY_MODE_SPLIT
}

async function loadSettings() {
  isSettingsLoading.value = true
  settingsErrorText.value = ''
  try {
    const response = await fetchPayrollSettings()
    applyLoadedSettings(response?.payroll_settings ?? {})
  } catch (error) {
    toastRequestError(error, LOAD_SETTINGS_FAILED_MESSAGE)
  } finally {
    isSettingsLoading.value = false
  }
}

function findSettingsError() {
  return validateNetPayFloor(netPayFloorInput.value) ||
    validateLateReductionFactor(lateReductionFactorInput.value) ||
    validateGraceMinutes(graceMinutesInput.value)
}

function buildSettingsForm() {
  return {
    net_pay_floor: netPayFloorInput.value,
    late_reduction_factor: lateReductionFactorInput.value,
    grace_minutes: graceMinutesInput.value,
    statutory_pay_mode: statutoryPayModeInput.value,
  }
}

function applySaveError(error) {
  const errors = error.response?.data?.errors ?? {}
  settingsErrorText.value =
    errors.net_pay_floor?.[0] ??
    errors.late_reduction_factor?.[0] ??
    errors.grace_minutes?.[0] ??
    errors.statutory_pay_mode?.[0] ??
    error.response?.data?.message ??
    SETTINGS_SAVE_FAILED_MESSAGE
}

async function saveSettings() {
  if (isSettingsSaving.value) return
  const errorMessage = findSettingsError()
  if (errorMessage) {
    settingsErrorText.value = errorMessage
    return
  }
  const settingsForm = buildSettingsForm()
  isSettingsSaving.value = true
  settingsErrorText.value = ''
  try {
    const response = await updatePayrollSettings(buildPayrollSettingsPayload(settingsForm))
    applyLoadedSettings(response?.payroll_settings ?? settingsForm)
    toast.success(SETTINGS_SAVE_SUCCESS_MESSAGE)
  } catch (error) {
    applySaveError(error)
  } finally {
    isSettingsSaving.value = false
  }
}

onMounted(loadSettings)
</script>

<template>
  <div>
    <h2 class="text-sm font-bold text-ink">{{ SECTION_TITLE }}</h2>
    <div class="mt-2 flex flex-wrap items-end gap-2">
      <label class="text-sm font-semibold text-ink">
        {{ SETTINGS_LABEL }}
        <input
          v-model="netPayFloorInput"
          type="text"
          inputmode="decimal"
          :class="[INPUT_CLASS, 'mt-1 block w-40']"
          :disabled="isSettingsLoading || isSettingsSaving"
        />
      </label>
      <label class="text-sm font-semibold text-ink">
        {{ LATE_FACTOR_LABEL }}
        <input
          v-model="lateReductionFactorInput"
          type="text"
          inputmode="decimal"
          :class="[INPUT_CLASS, 'mt-1 block w-28']"
          :disabled="isSettingsLoading || isSettingsSaving"
        />
      </label>
      <label class="text-sm font-semibold text-ink">
        {{ GRACE_MINUTES_LABEL }}
        <input
          v-model="graceMinutesInput"
          type="text"
          inputmode="numeric"
          :class="[INPUT_CLASS, 'mt-1 block w-24']"
          :disabled="isSettingsLoading || isSettingsSaving"
        />
      </label>
      <label class="text-sm font-semibold text-ink">
        {{ STATUTORY_MODE_LABEL }}
        <select
          v-model="statutoryPayModeInput"
          :class="[INPUT_CLASS, 'mt-1 block w-full']"
          :disabled="isSettingsLoading || isSettingsSaving"
        >
          <option v-for="option in STATUTORY_PAY_MODE_OPTIONS" :key="option.value" :value="option.value">{{ option.label }}</option>
        </select>
      </label>
      <button type="button" :class="[SECONDARY_BUTTON_CLASS, 'text-ink']" :disabled="isSettingsLoading || isSettingsSaving" @click="saveSettings">
        {{ isSettingsSaving ? 'Saving…' : SETTINGS_SAVE_LABEL }}
      </button>
    </div>
    <p class="mt-1 text-xs text-ink-muted">{{ SETTINGS_HINT }} {{ LATE_FACTOR_HINT }} {{ GRACE_MINUTES_HINT }} {{ STATUTORY_MODE_HINT }}</p>
    <p v-if="settingsErrorText" class="mt-1 text-sm text-danger">{{ settingsErrorText }}</p>
  </div>
</template>
