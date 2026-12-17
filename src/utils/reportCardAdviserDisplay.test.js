import { describe, it, expect } from 'vitest'
import {
  ATTENDANCE_MONTHS,
  OBSERVED_VALUES,
  buildDaysPresentText,
  buildRatingsDraft,
  buildUnfinalizedQuartersText,
  filterReportCardsByStrand,
  listStrandOptions,
} from '@/utils/reportCardAdviserDisplay.js'

describe('ratings draft', () => {
  it('(1) fills defaults when a quarter has no rating yet', () => {
    const draft = buildRatingsDraft(undefined, 1)
    expect(OBSERVED_VALUES).toHaveLength(5)
    expect(draft.observed_values).toEqual({ responsible: '', obedient: '', compassionate: '', kind: '', service_oriented: '' })
    expect(ATTENDANCE_MONTHS[0]).toEqual({ month: 'June', schoolDays: 15 })
    expect(draft.attendance.June).toEqual({ school_days: 15, days_absent: 0 })
  })

  it('(2) loads the saved rating for the picked quarter', () => {
    const ratings = {
      1: {
        observed_values: { responsible: 'AO', kind: 'SO' },
        attendance: { June: { school_days: 15, days_absent: 2 } },
      },
    }
    const draft = buildRatingsDraft(ratings, 1)
    expect(draft.observed_values.responsible).toBe('AO')
    expect(draft.observed_values.kind).toBe('SO')
    expect(draft.attendance.June).toEqual({ school_days: 15, days_absent: 2 })
  })

  it('(3) computes days present from the inputs', () => {
    expect(buildDaysPresentText('15', '2')).toBe('13')
    expect(buildDaysPresentText('10', '12')).toBe('0')
    expect(buildDaysPresentText('', '2')).toBe('—')
  })
})

describe('strand filter and finalization text', () => {
  const cards = [
    { key: 1, programCode: 'STEM', programName: 'Science, Technology, Engineering and Mathematics' },
    { key: 2, programCode: 'ABM', programName: 'Accountancy, Business and Management' },
    { key: 3, programCode: 'STEM', programName: 'Science, Technology, Engineering and Mathematics' },
    { key: 4, programCode: null, programName: null },
  ]

  it('(4) lists unique strands and filters cards by strand', () => {
    expect(listStrandOptions(cards)).toEqual([
      { value: 'STEM', label: 'Science, Technology, Engineering and Mathematics' },
      { value: 'ABM', label: 'Accountancy, Business and Management' },
    ])
    expect(filterReportCardsByStrand(cards, 'STEM').map((card) => card.key)).toEqual([1, 3])
    expect(filterReportCardsByStrand(cards, '')).toHaveLength(4)
  })

  it('(5) names only the unfinalized quarters', () => {
    const text = buildUnfinalizedQuartersText([
      { quarter: 1, label: 'Quarter 1', is_finalized: true },
      { quarter: 2, label: 'Quarter 2', is_finalized: false },
      { quarter: 3, label: 'Quarter 3', is_finalized: false },
    ])
    expect(text).toBe('Quarter 2, Quarter 3')
    expect(buildUnfinalizedQuartersText([{ quarter: 1, label: 'Quarter 1', is_finalized: true }])).toBe('')
  })
})
