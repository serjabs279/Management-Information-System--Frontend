<script setup>
import { computed, reactive, ref, watch } from 'vue'
import Modal from '@/components/modal/Modal.vue'
import {
  buildCompositeGroupDraft,
  toggleDraftEntry,
  validateCompositeGroupDraft,
} from '@/utils/compositeGroupDisplay.js'

const ADD_TITLE = 'Add composite group'
const EDIT_TITLE = 'Edit composite group'
const LABEL_FIELD_LABEL = 'Group name'
const LABEL_PLACEHOLDER = 'For example MAPEH'
const COMPONENTS_LABEL = 'Component subjects'
const HINT_TEXT = 'The composite grade is the whole-number average of the component grades. It is blank when any component is missing for a quarter.'
const EMPTY_ENTRIES_TEXT = 'Add curriculum subjects first, then group them.'
const SAVE_LABEL = 'Save group'
const CANCEL_LABEL = 'Cancel'
const LABEL_CLASS = 'mb-1 block text-sm font-semibold text-ink'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1'
const ERROR_CLASS = 'text-sm font-semibold text-danger'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-accent bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  isOpen: { type: Boolean, required: true },
  group: { type: Object, default: null },
  entryOptions: { type: Array, required: true },
  isSaving: { type: Boolean, default: false },
  serverErrorText: { type: String, default: '' },
})

const emit = defineEmits(['close', 'save'])

const draft = reactive({ label: '', entryIds: [] })
const localErrorText = ref('')

const modalTitle = computed(() => (props.group ? EDIT_TITLE : ADD_TITLE))
const errorText = computed(() => localErrorText.value || props.serverErrorText)

function resetDraft() {
  const nextDraft = buildCompositeGroupDraft(props.group)
  draft.label = nextDraft.label
  draft.entryIds = nextDraft.entryIds
  localErrorText.value = ''
}

watch(
  () => [props.isOpen, props.group],
  () => {
    if (props.isOpen) resetDraft()
  },
  { immediate: true },
)

function toggleEntry(option) {
  if (option.isDisabled) return
  draft.entryIds = toggleDraftEntry(draft.entryIds, option.entryId)
}

function submit() {
  const validationError = validateCompositeGroupDraft(draft, props.entryOptions)
  if (validationError !== '') {
    localErrorText.value = validationError
    return
  }
  localErrorText.value = ''
  emit('save', { label: draft.label.trim(), entryIds: [...draft.entryIds] })
}
</script>

<template>
  <Modal :is-open="isOpen" :title="modalTitle" size="lg" @close="emit('close')">
    <div class="space-y-4">
      <p class="text-sm text-ink-muted">{{ HINT_TEXT }}</p>
      <label class="block">
        <span :class="LABEL_CLASS">{{ LABEL_FIELD_LABEL }}</span>
        <input v-model="draft.label" type="text" maxlength="100" :placeholder="LABEL_PLACEHOLDER" :class="INPUT_CLASS" />
      </label>

      <fieldset>
        <legend :class="LABEL_CLASS">{{ COMPONENTS_LABEL }}</legend>
        <p v-if="entryOptions.length === 0" class="text-sm text-ink-muted">{{ EMPTY_ENTRIES_TEXT }}</p>
        <div v-else class="max-h-72 space-y-1 overflow-y-auto rounded-md border border-line p-2">
          <label
            v-for="option in entryOptions"
            :key="option.entryId"
            class="flex items-center gap-2 rounded px-2 py-1.5 text-sm"
            :class="option.isDisabled ? 'cursor-not-allowed text-ink-muted' : 'cursor-pointer text-ink hover:bg-accent-soft/40'"
          >
            <input
              type="checkbox"
              :checked="draft.entryIds.includes(option.entryId)"
              :disabled="option.isDisabled"
              @change="toggleEntry(option)"
            />
            <span>{{ option.label }}</span>
            <span v-if="option.disabledReason" class="ml-auto text-xs text-ink-muted">{{ option.disabledReason }}</span>
          </label>
        </div>
      </fieldset>

      <p v-if="errorText" :class="ERROR_CLASS" role="alert">{{ errorText }}</p>
    </div>

    <template #footer>
      <button type="button" :class="SECONDARY_BUTTON_CLASS" :disabled="isSaving" @click="emit('close')">{{ CANCEL_LABEL }}</button>
      <button type="button" :class="PRIMARY_BUTTON_CLASS" :disabled="isSaving || entryOptions.length === 0" @click="submit">
        {{ isSaving ? 'Saving…' : SAVE_LABEL }}
      </button>
    </template>
  </Modal>
</template>
