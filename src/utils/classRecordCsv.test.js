import { describe, it, expect } from 'vitest'
import { buildClassRecordCsvColumns, buildClassRecordCsvRows } from '@/utils/classRecordCsv.js'
import { groupActivityColumns } from '@/utils/classRecordDisplay.js'

const COLUMN_GROUPS = groupActivityColumns([{ id: 4, component: 'ww', title: 'Quiz 1' }], { ww: 30, pt: 50, qa: 20 })

const GRADE_ROW = {
  key: 70,
  studentId: 7,
  name: 'Cruz, Ana B.',
  lrn: '109827364512',
  scoreByActivityId: { 4: '18' },
  grades: {
    ww_total: '18',
    ww_percentage: '90.00',
    ww_weighted: '27.00',
    pt_total: '—',
    pt_percentage: '—',
    pt_weighted: '—',
    qa_total: '—',
    qa_percentage: '—',
    qa_weighted: '—',
    initial_grade: '79.30',
    quarterly_grade: '87',
    remarks: 'Passed',
  },
}

describe('class record CSV', () => {
  it('(1) builds name, LRN, activity, summary and grade columns in grid order', () => {
    const columns = buildClassRecordCsvColumns(COLUMN_GROUPS)
    expect(columns.slice(0, 3).map((column) => column.label)).toEqual(['Student', 'LRN', 'WW Quiz 1'])
    expect(columns.slice(-3).map((column) => column.label)).toEqual(['Initial', 'Quarterly', 'Remarks'])
    expect(columns).toHaveLength(2 + 1 + 9 + 3)
    expect(columns[3].label).toBe('WW Total')
  })

  it('(2) builds one row with the displayed scores and grades', () => {
    const [csvRow] = buildClassRecordCsvRows(COLUMN_GROUPS, [GRADE_ROW])
    expect(csvRow).toMatchObject({
      student: 'Cruz, Ana B.',
      lrn: '109827364512',
      'activity-4': '18',
      ww_weighted: '27.00',
      quarterly_grade: '87',
      remarks: 'Passed',
    })
  })
})
