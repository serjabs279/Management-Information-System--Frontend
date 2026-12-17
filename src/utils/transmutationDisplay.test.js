import { describe, it, expect } from 'vitest'
import {
  findTransmutationOption,
  TRANSMUTATION_MATATAG_2026,
  TRANSMUTATION_NONE,
  TRANSMUTATION_OPTIONS,
  TRANSMUTATION_PRIOR_2026,
} from '@/utils/transmutationDisplay.js'

describe('transmutation options', () => {
  it('(1) lists the three DepEd policies in order', () => {
    expect(TRANSMUTATION_OPTIONS.map((option) => option.value)).toEqual([
      TRANSMUTATION_PRIOR_2026,
      TRANSMUTATION_MATATAG_2026,
      TRANSMUTATION_NONE,
    ])
    expect(TRANSMUTATION_OPTIONS.map((option) => option.label)).toEqual([
      'Before SY 2026-2027',
      'SY 2026-2027 transmutation',
      'No transmutation',
    ])
  })

  it('(2) finds a policy and falls back to the first option', () => {
    expect(findTransmutationOption(TRANSMUTATION_MATATAG_2026).label).toBe('SY 2026-2027 transmutation')
    expect(findTransmutationOption('unknown').value).toBe(TRANSMUTATION_PRIOR_2026)
    expect(findTransmutationOption(null).value).toBe(TRANSMUTATION_PRIOR_2026)
  })
})
