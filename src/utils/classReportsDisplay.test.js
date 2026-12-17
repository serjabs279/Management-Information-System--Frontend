import { describe, expect, it } from 'vitest'
import {
  buildDifficultyRows,
  buildProgressCard,
  buildSummaryRows,
  SUMMARY_CSV_COLUMNS,
} from '@/utils/classReportsDisplay.js'

const CLASS_RECORD = {
  weights: { ww: 30, pt: 50, qa: 20 },
  activities: [
    { id: 1, component: 'ww', title: 'Quiz 1', highest_possible_score: 20 },
    { id: 2, component: 'pt', title: 'Project', highest_possible_score: 50 },
  ],
  students: [
    {
      enrollment_id: 1,
      student_id: 10,
      last_name: 'Aquino',
      first_name: 'Maria',
      middle_name: null,
      lrn: '109827364512',
      gender: 'female',
      status: 'enrolled',
      scores: [
        { activity_id: 1, score: '15.0', effective_score: '15.00' },
        { activity_id: 2, score: null, effective_score: null },
      ],
      ww: { percentage: '75.00', weighted: '22.50' },
      pt: { percentage: '0.00', weighted: '0.00' },
      qa: { percentage: '0.00', weighted: '0.00' },
      initial_grade: '22.50',
      quarterly_grade: 66,
    },
    {
      enrollment_id: 2,
      student_id: 11,
      last_name: 'Bonifacio',
      first_name: 'Jose',
      middle_name: null,
      lrn: '109827364513',
      gender: 'male',
      status: 'enrolled',
      scores: [{ activity_id: 1, score: '18.0', effective_score: '18.00' }],
      ww: { percentage: '90.00', weighted: '27.00' },
      pt: { percentage: '0.00', weighted: '0.00' },
      qa: { percentage: '0.00', weighted: '0.00' },
      initial_grade: '27.00',
      quarterly_grade: 69,
    },
  ],
}

describe('buildProgressCard', () => {
  it('shows the learner profile, components and assessments', () => {
    const card = buildProgressCard(CLASS_RECORD, 10)

    expect(card.name).toBe('Aquino, Maria')
    expect(card.sex).toBe('F')
    expect(card.initialGrade).toBe('22.50')
    expect(card.quarterlyGrade).toBe(66)
    expect(card.remarks).toBe('Failed')
    expect(card.components.map((component) => component.label)).toEqual([
      'Written Works',
      'Performance Tasks',
      'Quarterly Exam',
    ])
    expect(card.components[0].weight).toBe('30%')
    expect(card.components[0].percentage).toBe('75.00')
    expect(card.components[0].assessments[0]).toMatchObject({
      title: 'Quiz 1',
      scoreText: '15',
      percentText: '75.00%',
    })
    expect(card.components[1].assessments[0]).toMatchObject({
      scoreText: '—',
      percentText: '—',
    })
  })

  it('returns null for an unknown learner', () => {
    expect(buildProgressCard(CLASS_RECORD, 999)).toBeNull()
  })
})

describe('buildDifficultyRows', () => {
  it('computes the mean, pass ratio and difficulty label', () => {
    const rows = buildDifficultyRows(CLASS_RECORD)

    expect(rows).toHaveLength(2)
    expect(rows[0]).toMatchObject({
      categoryLabel: 'Written Works',
      title: 'Quiz 1',
      highest: 20,
      scoredCount: 2,
      meanText: '16.50',
      meanPercentText: '82.50%',
      passedCount: 2,
      passRatioText: '2/2',
      difficultyLabel: 'Moderate',
    })
    expect(rows[1]).toMatchObject({
      scoredCount: 0,
      meanText: '—',
      passRatioText: '—',
      difficultyLabel: '—',
    })
  })
})

describe('buildSummaryRows', () => {
  it('lists every learner with weighted parts and remarks', () => {
    const rows = buildSummaryRows(CLASS_RECORD)

    expect(rows[0]).toEqual({
      key: 10,
      number: 1,
      name: 'Aquino, Maria',
      lrn: '109827364512',
      sex: 'F',
      wwWeighted: '22.50',
      ptWeighted: '0.00',
      qaWeighted: '0.00',
      initialGrade: '22.50',
      quarterlyGrade: 66,
      remarks: 'Failed',
    })
    expect(rows[1].sex).toBe('M')
    expect(SUMMARY_CSV_COLUMNS.map((column) => column.key)).toContain('quarterlyGrade')
  })
})
