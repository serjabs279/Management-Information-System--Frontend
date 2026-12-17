import { describe, it, expect } from 'vitest'
import {
  ALL_GENDERS_KEY,
  buildRankingRows,
  buildRankingSummary,
  listRankingPeriodTabs,
  pickDefaultRankingPeriodKey,
} from '@/utils/advisoryRankingsDisplay.js'

function buildRankings() {
  return {
    periods: [
      {
        key: 'final',
        label: 'Final Grades',
        quarter: null,
        summary: { ranked_count: 2, honors_candidates: 1, class_average: 89, highest_average: 91, lowest_average: 87 },
        rows: [
          { student_id: 1, lrn: '111', last_name: 'Cruz', first_name: 'Ana', middle_name: 'B.', gender: 'female', rounded_average: 91, honors: 'With Honors', promotion: 'Promoted', rank: 1 },
          { student_id: 2, lrn: '222', last_name: 'Reyes', first_name: 'Ben', middle_name: null, gender: 'male', rounded_average: 87, honors: null, promotion: 'Promoted', rank: 2 },
        ],
      },
      { key: 'q1', label: 'Quarter 1', quarter: 1, summary: {}, rows: [] },
    ],
  }
}

describe('ranking tabs and defaults', () => {
  it('(1) lists tabs and picks the first period', () => {
    const rankings = buildRankings()
    expect(listRankingPeriodTabs(rankings)).toEqual([
      { key: 'final', label: 'Final Grades' },
      { key: 'q1', label: 'Quarter 1' },
    ])
    expect(pickDefaultRankingPeriodKey(rankings)).toBe('final')
    expect(pickDefaultRankingPeriodKey(null)).toBe('')
  })
})

describe('buildRankingSummary', () => {
  it('(2) builds five summary cards and dashes missing values', () => {
    const cards = buildRankingSummary(buildRankings().periods[0])
    expect(cards.map((card) => card.value)).toEqual(['2', '89', '91', '87', '1'])
    const emptyCards = buildRankingSummary(buildRankings().periods[1])
    expect(emptyCards.every((card) => card.value === '—')).toBe(true)
  })
})

describe('buildRankingRows', () => {
  it('(3) maps rows with dashes for missing honors', () => {
    const rows = buildRankingRows(buildRankings().periods[0])
    expect(rows).toHaveLength(2)
    expect(rows[0]).toMatchObject({ rank: '1', name: 'Cruz, Ana B.', gender: 'Female', average: '91', honors: 'With Honors', promotion: 'Promoted' })
    expect(rows[1]).toMatchObject({ honors: '—', promotion: 'Promoted' })
  })

  it('(4) filters by search text and gender', () => {
    const period = buildRankings().periods[0]
    expect(buildRankingRows(period, { searchText: 'ben' }).map((row) => row.key)).toEqual([2])
    expect(buildRankingRows(period, { searchText: '222' }).map((row) => row.key)).toEqual([2])
    expect(buildRankingRows(period, { gender: 'female' }).map((row) => row.key)).toEqual([1])
    expect(buildRankingRows(period, { gender: ALL_GENDERS_KEY })).toHaveLength(2)
    expect(buildRankingRows(null)).toEqual([])
  })
})
