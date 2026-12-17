import { describe, it, expect } from 'vitest'
import {
  FINAL_PERIOD_KEY,
  buildMatrixPeriodTabs,
  buildMatrixRows,
  buildStudentDetail,
  isCompositeSubject,
  listQuarterSubjects,
  pickDefaultPeriodKey,
} from '@/utils/advisoryMatrixDisplay.js'

function buildMatrix(overrides = {}) {
  return {
    periods: [
      { key: 'final', label: 'Final Grades', quarter: null },
      { key: 'q1', label: 'Quarter 1', quarter: 1 },
      { key: 'q2', label: 'Quarter 2', quarter: 2 },
    ],
    subjects: [
      { curriculum_entry_id: 10, term_number: null, code: 'MATH7', name: 'Mathematics 7' },
      { curriculum_entry_id: 11, term_number: null, code: 'ENG7', name: 'English 7' },
    ],
    students: [
      {
        student_id: 1,
        last_name: 'Cruz',
        first_name: 'Ana',
        middle_name: 'Bautista',
        gender: 'female',
        subjects: {
          10: { quarters: { 1: 90, 2: 88 }, final_grade: 89 },
          11: { quarters: { 1: 85, 2: 87 }, final_grade: 86 },
        },
        averages: {
          final: { average: '87.50', rounded_average: 88, descriptor: 'Very Satisfactory' },
          q1: { average: '87.50', rounded_average: 88, descriptor: 'Very Satisfactory' },
          q2: { average: '87.50', rounded_average: 88, descriptor: 'Very Satisfactory' },
        },
        rank: 1,
      },
    ],
    ...overrides,
  }
}

describe('buildMatrixPeriodTabs', () => {
  it('(1) lists the period keys and labels', () => {
    expect(buildMatrixPeriodTabs(buildMatrix())).toEqual([
      { key: 'final', label: 'Final Grades' },
      { key: 'q1', label: 'Quarter 1' },
      { key: 'q2', label: 'Quarter 2' },
    ])
    expect(buildMatrixPeriodTabs(null)).toEqual([])
  })
})

describe('pickDefaultPeriodKey', () => {
  it('(2) picks final when a final average exists', () => {
    expect(pickDefaultPeriodKey(buildMatrix())).toBe(FINAL_PERIOD_KEY)
  })

  it('(3) picks the latest quarter with data when finals are incomplete', () => {
    const matrix = buildMatrix()
    matrix.students[0].averages.final = null
    expect(pickDefaultPeriodKey(matrix)).toBe('q2')

    matrix.students[0].averages.q2 = null
    expect(pickDefaultPeriodKey(matrix)).toBe('q1')

    matrix.students[0].averages.q1 = null
    expect(pickDefaultPeriodKey(matrix)).toBe(FINAL_PERIOD_KEY)
  })
})

describe('buildMatrixRows', () => {
  it('(4) builds the cells for a period and dashes missing grades', () => {
    const rows = buildMatrixRows(buildMatrix(), 'q1')
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({
      studentId: 1,
      number: 1,
      name: 'Cruz, Ana B.',
      gender: 'Female',
      cells: ['90', '85'],
      average: '88',
      rank: '1',
    })
  })

  it('(5) shows dashes when a grade or average is missing', () => {
    const matrix = buildMatrix()
    matrix.students[0].subjects[11].quarters[1] = null
    matrix.students[0].averages.q1 = null
    matrix.students[0].rank = null
    const rows = buildMatrixRows(matrix, 'q1')
    expect(rows[0].cells).toEqual(['90', '—'])
    expect(rows[0].average).toBe('—')
    expect(rows[0].rank).toBe('—')
  })
})

describe('buildStudentDetail', () => {
  it('(6) lists subject rows and averages with final last', () => {
    const detail = buildStudentDetail(buildMatrix(), 1)
    expect(detail.title).toBe('Cruz, Ana B.')
    expect(detail.columns.map((column) => column.key)).toEqual(['q1', 'q2', 'final'])
    expect(detail.rows).toEqual([
      { key: 10, label: 'MATH7 · Mathematics 7', values: ['90', '88', '89'] },
      { key: 11, label: 'ENG7 · English 7', values: ['85', '87', '86'] },
    ])
    expect(detail.averages.map((average) => average.value)).toEqual(['88', '88', '88'])
    expect(detail.rank).toBe('1')
  })

  it('(7) returns null for an unknown student', () => {
    expect(buildStudentDetail(buildMatrix(), 99)).toBeNull()
  })
})

describe('composite subjects', () => {
  function buildCompositeMatrix() {
    return buildMatrix({
      subjects: [
        { key: '10', curriculum_entry_id: 10, term_number: null, code: 'MUSIC', name: 'Music & Arts', is_composite: false },
        { key: '11', curriculum_entry_id: 11, term_number: null, code: 'PE', name: 'PE & Health', is_composite: false },
        { key: 'composite:3', curriculum_entry_id: null, term_number: null, code: 'MAPEH', name: 'MAPEH', is_composite: true, component_keys: ['10', '11'] },
      ],
      students: [
        {
          student_id: 1,
          last_name: 'Cruz',
          first_name: 'Ana',
          gender: 'female',
          subjects: {
            10: { quarters: { 1: 82 }, final_grade: 82 },
            11: { quarters: { 1: 87 }, final_grade: 87 },
            'composite:3': { quarters: { 1: 85 }, final_grade: 85, is_composite: true },
          },
          averages: { final: null, q1: { average: '85.00', rounded_average: 85, descriptor: 'Very Satisfactory' } },
          rank: null,
        },
      ],
    })
  }

  it('(8) shows composite cells from the composite key and flags the column', () => {
    const matrix = buildCompositeMatrix()
    expect(isCompositeSubject(matrix.subjects[2])).toBe(true)
    expect(isCompositeSubject(matrix.subjects[0])).toBe(false)
    const rows = buildMatrixRows(matrix, 'q1')
    expect(rows[0].cells).toEqual(['82', '87', '85'])
    const detail = buildStudentDetail(matrix, 1)
    expect(detail.rows.map((row) => row.label)).toEqual(['MUSIC · Music & Arts', 'PE · PE & Health', 'MAPEH'])
    expect(detail.rows[2].values).toEqual(['85', '—', '85'])
  })

  it('(9) keeps only real curriculum entries in the subject management list', () => {
    const subjects = listQuarterSubjects(buildCompositeMatrix())
    expect(subjects.map((subject) => subject.entryId)).toEqual([10, 11])
  })
})
