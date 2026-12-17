<script setup>
import { computed, ref, watch } from 'vue'
import Modal from '@/components/modal/Modal.vue'
import { importTsekScores, previewTsekImport } from '@/services/gradingService.js'

const HTTP_UNAUTHORIZED = 401
const HTTP_FORBIDDEN = 403
const TITLE = 'Import TSEK scores'
const CHOOSE_LABEL = 'Choose TSEK scores file (.json)'
const IMPORT_LABEL = 'Import scores'
const IMPORTING_LABEL = 'Importing…'
const CANCEL_LABEL = 'Cancel'
const PREVIEW_FAILED_MESSAGE = 'Could not read the TSEK file.'
const IMPORT_FAILED_MESSAGE = 'Could not import the TSEK scores.'
const BLOCKED_TEXT = 'Fix these problems before importing:'
const WARNINGS_TITLE = 'Warnings'
const CHECKS_TITLE = 'File check'
const ROWS_TITLE = 'Learner preview'
const TARGET_TITLE = 'Target assessment'
const NO_ROWS_TEXT = 'No learner rows in this file.'
const STATUS_LABELS = Object.freeze({
  score: 'Score',
  'missing-result': 'Missing result',
  'needs-review': 'Needs review',
  incomplete: 'Incomplete',
  invalid: 'Invalid',
  unmatched: 'Unmatched',
})
const STATUS_CLASSES = Object.freeze({
  score: 'text-success',
  'missing-result': 'text-ink-muted',
  'needs-review': 'text-warning',
  incomplete: 'text-warning',
  invalid: 'text-danger',
  unmatched: 'text-danger',
})
const CHECK_CLASSES = Object.freeze({
  match: 'text-success',
  warning: 'text-warning',
  mismatch: 'text-danger',
})
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  isOpen: { type: Boolean, required: true },
  classId: { type: Number, default: null },
  quarter: { type: Number, default: null },
})

const emit = defineEmits(['close', 'imported'])

const tsekFile = ref(null)
const preview = ref(null)
const errorText = ref('')
const isPreviewing = ref(false)
const isImporting = ref(false)
let fileInput = null

const canImport = computed(() => Boolean(preview.value?.can_import) && !isImporting.value && !isPreviewing.value)

function toastableMessage(error, fallbackMessage) {
  const status = error.response?.status
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return ''
  const validationErrors = error.response?.data?.errors
  const firstError = validationErrors ? Object.values(validationErrors)[0]?.[0] : ''
  return firstError || error.response?.data?.message || fallbackMessage
}

function resetState() {
  tsekFile.value = null
  preview.value = null
  errorText.value = ''
  isPreviewing.value = false
  isImporting.value = false
  if (fileInput) fileInput.value = ''
}

function closeModal() {
  if (isImporting.value) return
  emit('close')
}

async function readFile(event) {
  const selectedFile = event.target.files?.[0] ?? null
  if (!selectedFile) return
  tsekFile.value = selectedFile
  preview.value = null
  errorText.value = ''
  isPreviewing.value = true
  try {
    const response = await previewTsekImport({ classId: props.classId, quarter: props.quarter }, selectedFile)
    preview.value = response?.tsek_preview ?? null
  } catch (error) {
    errorText.value = toastableMessage(error, PREVIEW_FAILED_MESSAGE)
  } finally {
    isPreviewing.value = false
  }
}

async function confirmImport() {
  if (!canImport.value || !tsekFile.value) return
  isImporting.value = true
  errorText.value = ''
  try {
    const response = await importTsekScores({ classId: props.classId, quarter: props.quarter }, tsekFile.value)
    emit('imported', response)
  } catch (error) {
    errorText.value = toastableMessage(error, IMPORT_FAILED_MESSAGE)
  } finally {
    isImporting.value = false
  }
}

watch(
  () => props.isOpen,
  (isNowOpen) => {
    if (isNowOpen) resetState()
  },
)
</script>

<template>
  <Modal :is-open="isOpen" :title="TITLE" size="lg" @close="closeModal">
    <label class="block text-sm font-semibold text-ink">
      {{ CHOOSE_LABEL }}
      <input
        ref="fileInput"
        type="file"
        accept=".json,application/json"
        :disabled="isImporting || isPreviewing"
        class="mt-1 block w-full text-sm text-ink"
        @change="readFile"
      />
    </label>
    <p v-if="isPreviewing" class="mt-3 text-sm text-ink-muted">Checking file…</p>
    <p v-if="errorText !== ''" class="mt-3 text-sm font-semibold text-danger">{{ errorText }}</p>

    <div v-if="preview" class="mt-4 space-y-4">
      <div>
        <h3 class="text-sm font-semibold text-ink">{{ TARGET_TITLE }}</h3>
        <p class="mt-1 text-sm text-ink">
          {{ preview.file.assessment_name }} · {{ preview.file.category }} · {{ preview.file.total_points }} points
          <span v-if="preview.file.exam_code" class="text-ink-muted"> · Code {{ preview.file.exam_code }}</span>
        </p>
      </div>

      <div>
        <h3 class="text-sm font-semibold text-ink">{{ CHECKS_TITLE }}</h3>
        <table class="mt-1 w-full text-left text-sm">
          <tbody>
            <tr v-for="check in preview.checks" :key="check.field" class="border-b border-line">
              <th scope="row" class="px-2 py-1 font-semibold text-ink">{{ check.field }}</th>
              <td class="px-2 py-1 text-ink-muted">File: {{ check.file_value || '—' }}</td>
              <td class="px-2 py-1 text-ink-muted">Class: {{ check.class_value || '—' }}</td>
              <td class="px-2 py-1 text-right font-semibold" :class="CHECK_CLASSES[check.status]">{{ check.status }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-if="preview.warnings.length > 0">
        <h3 class="text-sm font-semibold text-warning">{{ WARNINGS_TITLE }}</h3>
        <ul class="mt-1 list-disc pl-5 text-sm text-ink">
          <li v-for="(warning, index) in preview.warnings" :key="index">{{ warning }}</li>
        </ul>
      </div>

      <div v-if="preview.blocking_problems.length > 0" class="rounded-md border border-danger bg-surface p-3">
        <p class="text-sm font-semibold text-danger">{{ BLOCKED_TEXT }}</p>
        <ul class="mt-1 list-disc pl-5 text-sm text-ink">
          <li v-for="(problem, index) in preview.blocking_problems" :key="index">{{ problem }}</li>
        </ul>
      </div>

      <div>
        <h3 class="text-sm font-semibold text-ink">{{ ROWS_TITLE }}</h3>
        <p v-if="preview.rows.length === 0" class="mt-1 text-sm text-ink-muted">{{ NO_ROWS_TEXT }}</p>
        <table v-else class="mt-1 w-full text-left text-sm">
          <thead>
            <tr class="border-b border-line">
              <th scope="col" class="px-2 py-1 font-semibold text-ink">LRN</th>
              <th scope="col" class="px-2 py-1 font-semibold text-ink">Name</th>
              <th scope="col" class="px-2 py-1 text-right font-semibold text-ink">Points</th>
              <th scope="col" class="px-2 py-1 text-right font-semibold text-ink">Status</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in preview.rows" :key="row.lrn" class="border-b border-line">
              <td class="px-2 py-1 tabular-nums text-ink">{{ row.lrn }}</td>
              <td class="px-2 py-1 text-ink">{{ row.name }}</td>
              <td class="px-2 py-1 text-right tabular-nums text-ink">{{ row.points_earned ?? '—' }}</td>
              <td class="px-2 py-1 text-right font-semibold" :class="STATUS_CLASSES[row.status]">
                {{ STATUS_LABELS[row.status] ?? row.status }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <template #footer>
      <button type="button" :class="SECONDARY_BUTTON_CLASS" :disabled="isImporting" @click="closeModal">
        {{ CANCEL_LABEL }}
      </button>
      <button type="button" :class="PRIMARY_BUTTON_CLASS" :disabled="!canImport" @click="confirmImport">
        {{ isImporting ? IMPORTING_LABEL : IMPORT_LABEL }}
      </button>
    </template>
  </Modal>
</template>
