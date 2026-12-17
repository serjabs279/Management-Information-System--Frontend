import { describe, it, expect } from 'vitest'
import {
  buildCompositeGroupDraft,
  buildCompositeGroupPayload,
  buildCompositeGroupRows,
  buildCompositeScope,
  listCompositeEntryOptions,
  toggleDraftEntry,
  validateCompositeGroupDraft,
} from '@/utils/compositeGroupDisplay.js'

function buildEntries() {
  return [
    { id: 10, term_number: null, subject: { code: 'MUSIC', name: 'Music & Arts' } },
    { id: 11, term_number: null, subject: { code: 'PE', name: 'PE & Health' } },
    { id: 12, term_number: null, subject: { code: 'ENG', name: 'English' } },
  ]
}

function buildGroups() {
  return [
    {
      id: 5,
      label: 'Languages',
      members: [{ curriculum_entry_id: 12, subject: { code: 'ENG', name: 'English' } }],
    },
    {
      id: 6,
      label: 'MAPEH',
      members: [
        { curriculum_entry_id: 10, subject: { code: 'MUSIC', name: 'Music & Arts' } },
        { curriculum_entry_id: 11, subject: { code: 'PE', name: 'PE & Health' } },
      ],
    },
  ]
}

describe('composite scope', () => {
  it('(1) needs a school year and grade level, and a strand for SHS', () => {
    expect(buildCompositeScope(1, 2, null, false)).toEqual({ school_year_id: 1, grade_level_id: 2, program_id: null })
    expect(buildCompositeScope(1, 2, 3, true)).toEqual({ school_year_id: 1, grade_level_id: 2, program_id: 3 })
    expect(buildCompositeScope(1, 2, null, true)).toBeNull()
    expect(buildCompositeScope(1, null, null, false)).toBeNull()
  })
})

describe('composite entry options', () => {
  it('(2) disables entries that already belong to another group and frees the edited group', () => {
    const options = listCompositeEntryOptions(buildEntries(), buildGroups())
    expect(options.map((option) => option.isDisabled)).toEqual([true, true, true])
    expect(options[0].disabledReason).toBe('Already in MAPEH')
    const editingOpts = listCompositeEntryOptions(buildEntries(), buildGroups(), 6)
    expect(editingOpts.map((option) => option.isDisabled)).toEqual([false, false, true])
  })
})

describe('composite draft and payload', () => {
  it('(3) builds a draft from a group and toggles entries', () => {
    const draft = buildCompositeGroupDraft(buildGroups()[1])
    expect(draft).toEqual({ label: 'MAPEH', entryIds: [10, 11] })
    expect(toggleDraftEntry(draft.entryIds, 11)).toEqual([10])
    expect(toggleDraftEntry(draft.entryIds, 12)).toEqual([10, 11, 12])
    expect(buildCompositeGroupDraft(null)).toEqual({ label: '', entryIds: [] })
  })

  it('(4) validates label, count, overlap and mixed terms', () => {
    const entries = buildEntries()
    const options = listCompositeEntryOptions(entries, [])
    expect(validateCompositeGroupDraft({ label: '', entryIds: [10, 11] }, options)).toContain('group name')
    expect(validateCompositeGroupDraft({ label: 'MAPEH', entryIds: [10] }, options)).toContain('at least two')
    const overlapOptions = listCompositeEntryOptions(entries, buildGroups())
    expect(validateCompositeGroupDraft({ label: 'New', entryIds: [12, 10] }, overlapOptions)).toContain('already in another')
    const mixedTermOptions = listCompositeEntryOptions(
      [
        { id: 1, term_number: 1, subject: { code: 'A', name: 'A' } },
        { id: 2, term_number: 2, subject: { code: 'B', name: 'B' } },
      ],
      [],
    )
    expect(validateCompositeGroupDraft({ label: 'Mix', entryIds: [1, 2] }, mixedTermOptions)).toContain('same term')
    expect(validateCompositeGroupDraft({ label: 'MAPEH', entryIds: [10, 11] }, options)).toBe('')
  })

  it('(5) builds the API payload and list rows', () => {
    const scope = buildCompositeScope(1, 2, null, false)
    expect(buildCompositeGroupPayload(scope, { label: '  MAPEH ', entryIds: [10, 11] })).toEqual({
      school_year_id: 1,
      grade_level_id: 2,
      program_id: null,
      label: 'MAPEH',
      curriculum_entry_ids: [10, 11],
    })
    expect(buildCompositeGroupRows(buildGroups())).toEqual([
      { id: 5, label: 'Languages', componentsText: 'English' },
      { id: 6, label: 'MAPEH', componentsText: 'Music & Arts + PE & Health' },
    ])
  })
})
