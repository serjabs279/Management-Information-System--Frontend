const MIN_COMPONENTS = 2

function isRecordObject(record) {
  return record !== null && typeof record === 'object'
}

function listItems(list) {
  return Array.isArray(list) ? list.filter(isRecordObject) : []
}

function formatEntryLabel(entry) {
  const subject = entry?.subject ?? {}
  return `${subject.code ?? ''} — ${subject.name ?? ''}`.trim()
}

export function buildCompositeScope(schoolYearId, gradeLevelId, programId, isShs) {
  const hasYear = Number.isInteger(schoolYearId) && schoolYearId > 0
  const hasGrade = Number.isInteger(gradeLevelId) && gradeLevelId > 0
  if (!hasYear || !hasGrade) return null
  if (isShs && !(Number.isInteger(programId) && programId > 0)) return null
  return {
    school_year_id: schoolYearId,
    grade_level_id: gradeLevelId,
    program_id: isShs ? programId : null,
  }
}

export function buildCompositeGroupDraft(group) {
  if (!isRecordObject(group)) return { label: '', entryIds: [] }
  return {
    label: group.label ?? '',
    entryIds: listItems(group.members).map((member) => member.curriculum_entry_id),
  }
}

export function toggleDraftEntry(entryIds, entryId) {
  const currentIds = Array.isArray(entryIds) ? entryIds : []
  if (currentIds.includes(entryId)) return currentIds.filter((currentId) => currentId !== entryId)
  return [...currentIds, entryId]
}

export function listCompositeEntryOptions(entries, groups, editingGroupId = null) {
  const groupByEntryId = new Map()
  for (const group of listItems(groups)) {
    if (editingGroupId !== null && group.id === editingGroupId) continue
    for (const member of listItems(group.members)) {
      groupByEntryId.set(member.curriculum_entry_id, group.label)
    }
  }

  return listItems(entries).map((entry) => {
    const otherGroupLabel = groupByEntryId.get(entry.id)
    return {
      entryId: entry.id,
      termNumber: entry.term_number ?? null,
      label: formatEntryLabel(entry),
      isDisabled: otherGroupLabel !== undefined,
      disabledReason: otherGroupLabel ? `Already in ${otherGroupLabel}` : '',
    }
  })
}

export function validateCompositeGroupDraft(draft, entryOptions) {
  const label = String(draft?.label ?? '').trim()
  const entryIds = Array.isArray(draft?.entryIds) ? draft.entryIds : []
  if (label === '') return 'Enter a group name, for example MAPEH.'
  if (entryIds.length < MIN_COMPONENTS) return 'Choose at least two component subjects.'
  const selectedOptions = listItems(entryOptions).filter((option) => entryIds.includes(option.entryId))
  if (selectedOptions.some((option) => option.isDisabled)) return 'One of the subjects is already in another composite group.'
  const termKeys = new Set(selectedOptions.map((option) => (option.termNumber === null ? 'none' : String(option.termNumber))))
  if (termKeys.size > 1) return 'All components must belong to the same term.'
  return ''
}

export function buildCompositeGroupPayload(scope, draft) {
  return {
    school_year_id: scope?.school_year_id ?? null,
    grade_level_id: scope?.grade_level_id ?? null,
    program_id: scope?.program_id ?? null,
    label: String(draft?.label ?? '').trim(),
    curriculum_entry_ids: Array.isArray(draft?.entryIds) ? [...draft.entryIds] : [],
  }
}

export function buildGroupComponentsText(group) {
  const names = listItems(group?.members).map((member) => member.subject?.name ?? '')
  const filtered = names.filter((name) => name !== '')
  return filtered.length > 0 ? filtered.join(' + ') : '—'
}

export function buildCompositeGroupRows(groups) {
  return listItems(groups).map((group) => ({
    id: group.id,
    label: group.label ?? '',
    componentsText: buildGroupComponentsText(group),
  }))
}
