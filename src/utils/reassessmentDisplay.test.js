import { describe, expect, it } from 'vitest'
import {
  buildCellStatus,
  buildReassessmentSettings,
  findReassessmentOption,
  isMasteredScore,
  resolveEffectiveScore,
  REASSESSMENT_DEFAULTS,
} from '@/utils/reassessmentDisplay.js'

const ACTIVITY = { id: 1, allows_reassessment: true, highest_possible_score: 20 }
const ENABLED_SETTINGS = { is_enabled: true, policy: 'highest', mastery_threshold: 75, intervention_threshold: 50 }

describe('buildReassessmentSettings', () => {
  it('(1) falls back to the defaults without a server block', () => {
    expect(buildReassessmentSettings(null)).toEqual(REASSESSMENT_DEFAULTS)
  })

  it('(2) reads the server block and rejects an unknown policy', () => {
    expect(buildReassessmentSettings({ is_enabled: 1, policy: 'average', mastery_threshold: 80, intervention_threshold: 40 }))
      .toEqual({ is_enabled: true, policy: 'average', mastery_threshold: 80, intervention_threshold: 40 })
    expect(findReassessmentOption('nope').value).toBe('highest')
  })
})

describe('isMasteredScore', () => {
  it('(3) compares the score against the mastery share of the perfect score', () => {
    expect(isMasteredScore('15.0', 20, 75)).toBe(true)
    expect(isMasteredScore('14.9', 20, 75)).toBe(false)
    expect(isMasteredScore('', 20, 75)).toBe(false)
  })
})

describe('resolveEffectiveScore', () => {
  it('(4) applies the highest policy', () => {
    expect(resolveEffectiveScore('10.0', '15.0', 'highest')).toBe('15.0')
    expect(resolveEffectiveScore('18.0', '15.0', 'highest')).toBe('18.0')
  })

  it('(5) applies the replacement and average policies', () => {
    expect(resolveEffectiveScore('10.0', '15.0', 'replacement')).toBe('15.0')
    expect(resolveEffectiveScore('10.0', '15.0', 'average')).toBe('12.5')
    expect(resolveEffectiveScore('10.0', '', 'average')).toBe('10.0')
  })
})

describe('buildCellStatus', () => {
  it('(6) reports normal, mastered, eligible and reassessed', () => {
    expect(buildCellStatus('', '15.0', ACTIVITY, ENABLED_SETTINGS)).toBe('normal')
    expect(buildCellStatus('10.0', '15.0', ACTIVITY, REASSESSMENT_DEFAULTS)).toBe('normal')
    expect(buildCellStatus('18.0', '', ACTIVITY, ENABLED_SETTINGS)).toBe('mastered')
    expect(buildCellStatus('10.0', '', ACTIVITY, ENABLED_SETTINGS)).toBe('eligible')
    expect(buildCellStatus('10.0', '15.0', ACTIVITY, ENABLED_SETTINGS)).toBe('reassessed')
  })

  it('(7) ignores an activity that does not allow reassessment', () => {
    expect(buildCellStatus('10.0', '15.0', { ...ACTIVITY, allows_reassessment: false }, ENABLED_SETTINGS)).toBe('normal')
  })
})
