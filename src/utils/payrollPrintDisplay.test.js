import { describe, expect, it } from 'vitest'
import { buildPayrollRegister, buildPayrollRegisterColumns, formatRegisterAmount } from '@/utils/payrollPrintDisplay.js'

function buildItem(overrides = {}) {
  return {
    id: 1,
    employee_no: 'EMP-0001',
    employee_name: 'Cruz, Ana',
    basic_pay: '10000.00',
    gross_pay: '11000.00',
    deductions_total: '1500.00',
    net_pay: '9500.00',
    lines: [
      { id: 1, kind: 'earning', category: 'basic', code: 'BASIC', name: 'Basic pay', amount: '10000.00', employer_amount: null },
      { id: 2, kind: 'earning', category: 'recurring', code: 'RICE', name: 'Rice allowance', amount: '1000.00', employer_amount: null },
      { id: 3, kind: 'deduction', category: 'statutory', code: 'SSS', name: 'SSS contribution', amount: '500.00', employer_amount: '1000.00' },
      { id: 4, kind: 'deduction', category: 'statutory', code: 'PHILHEALTH', name: 'PhilHealth contribution', amount: '250.00', employer_amount: '250.00' },
      { id: 5, kind: 'deduction', category: 'statutory', code: 'PAGIBIG', name: 'Pag-IBIG contribution', amount: '100.00', employer_amount: '100.00' },
      { id: 6, kind: 'deduction', category: 'statutory', code: 'WITHHOLDING_TAX', name: 'Withholding tax', amount: '150.00', employer_amount: null },
      { id: 7, kind: 'deduction', category: 'loan', code: 'SSS_LOAN', name: 'SSS loan', amount: '500.00', employer_amount: null },
    ],
    ...overrides,
  }
}

describe('formatRegisterAmount', () => {
  it('groups weights and keeps two decimals', () => {
    expect(formatRegisterAmount('1234567.5')).toBe('1,234,567.50')
    expect(formatRegisterAmount(-250)).toBe('-250.00')
    expect(formatRegisterAmount(null)).toBe('0.00')
  })
})

describe('buildPayrollRegisterColumns', () => {
  it('returns no columns for an empty run', () => {
    expect(buildPayrollRegisterColumns([])).toEqual([])
    expect(buildPayrollRegisterColumns(null)).toEqual([])
  })

  it('orders employee, basic, extra earnings, gross, statutory, other deductions, totals, net and signature', () => {
    const columns = buildPayrollRegisterColumns([buildItem()])
    expect(columns.map((column) => column.key)).toEqual([
      'employee',
      'basic_pay',
      'earning:RICE',
      'gross_pay',
      'deduction:SSS',
      'deduction:PHILHEALTH',
      'deduction:PAGIBIG',
      'deduction:WITHHOLDING_TAX',
      'deduction:SSS_LOAN',
      'deductions_total',
      'net_pay',
      'signature',
    ])
    const labelByKey = Object.fromEntries(columns.map((column) => [column.key, column.label]))
    expect(labelByKey['deduction:PHILHEALTH']).toBe('PhilHealth')
    expect(labelByKey['deduction:PAGIBIG']).toBe('Pag-IBIG')
  })

  it('merges repeated line codes into one column', () => {
    const secondItem = buildItem({
      id: 2,
      lines: [
        { id: 10, kind: 'earning', category: 'recurring', code: 'RICE', name: 'Rice allowance', amount: '1000.00', employer_amount: null },
        { id: 11, kind: 'deduction', category: 'loan', code: 'SSS_LOAN', name: 'SSS loan', amount: '500.00', employer_amount: null },
      ],
    })
    const columns = buildPayrollRegisterColumns([buildItem(), secondItem])
    expect(columns.filter((column) => column.key === 'earning:RICE')).toHaveLength(1)
    expect(columns.filter((column) => column.key === 'deduction:SSS_LOAN')).toHaveLength(1)
  })
})

describe('buildPayrollRegister', () => {
  it('sums the cells for every employee into the totals row', () => {
    const secondItem = buildItem({ id: 2, basic_pay: '20000.00', gross_pay: '21000.00', deductions_total: '2500.00', net_pay: '18500.00' })
    const register = buildPayrollRegister([buildItem(), secondItem])
    expect(register.rows).toHaveLength(2)
    expect(register.rows[0].cells['earning:RICE']).toBe(1000)
    expect(register.rows[0].cells['deduction:SSS_LOAN']).toBe(500)
    expect(register.totals.basic_pay).toBe(30000)
    expect(register.totals.gross_pay).toBe(32000)
    expect(register.totals.deductions_total).toBe(4000)
    expect(register.totals.net_pay).toBe(28000)
  })

  it('adds up employer shares per statutory code', () => {
    const register = buildPayrollRegister([buildItem()])
    expect(register.employerTotals).toEqual([
      { key: 'employer:SSS', code: 'SSS', label: 'SSS', amount: 1000 },
      { key: 'employer:PHILHEALTH', code: 'PHILHEALTH', label: 'PhilHealth', amount: 250 },
      { key: 'employer:PAGIBIG', code: 'PAGIBIG', label: 'Pag-IBIG', amount: 100 },
    ])
    expect(register.employerTotal).toBe(1350)
  })

  it('returns empty totals for an empty run', () => {
    expect(buildPayrollRegister([])).toEqual({ columns: [], rows: [], totals: { basic_pay: 0, gross_pay: 0, deductions_total: 0, net_pay: 0 }, employerTotals: [], employerTotal: 0 })
  })
})
