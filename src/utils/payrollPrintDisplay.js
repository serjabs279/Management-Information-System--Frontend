import { splitItemLines } from '@/utils/payrollRunDisplay.js'

const STATUTORY_CODE_ORDER = Object.freeze(['SSS', 'PHILHEALTH', 'PAGIBIG', 'WITHHOLDING_TAX'])
const STATUTORY_LABELS = Object.freeze({
  SSS: 'SSS',
  PHILHEALTH: 'PhilHealth',
  PAGIBIG: 'Pag-IBIG',
  WITHHOLDING_TAX: 'Withholding tax',
})
const EMPLOYEE_COLUMN = Object.freeze({ key: 'employee', label: 'Employee', group: 'text' })
const SIGNATURE_COLUMN = Object.freeze({ key: 'signature', label: 'Employee signature', group: 'signature' })
const FIXED_AMOUNT_COLUMNS = Object.freeze({
  basic_pay: Object.freeze({ key: 'basic_pay', label: 'Basic pay', group: 'amount' }),
  gross_pay: Object.freeze({ key: 'gross_pay', label: 'Gross pay', group: 'amount' }),
  deductions_total: Object.freeze({ key: 'deductions_total', label: 'Total deductions', group: 'amount' }),
  net_pay: Object.freeze({ key: 'net_pay', label: 'Net pay', group: 'amount' }),
})

function toAmount(value) {
  const numeric = Number(value)
  return Number.isFinite(numeric) ? numeric : 0
}

export function formatRegisterAmount(value) {
  const numeric = toAmount(value)
  const [wholePart, decimalPart] = Math.abs(numeric).toFixed(2).split('.')
  const groupedWhole = wholePart.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  return `${numeric < 0 ? '-' : ''}${groupedWhole}.${decimalPart}`
}

function addLineColumn(columns, seenKeys, group, line) {
  const code = line?.code ?? ''
  const label = line?.name ?? code
  const columnKey = `${group}:${code || label}`
  if (seenKeys.has(columnKey)) return
  seenKeys.add(columnKey)
  columns.push({
    key: columnKey,
    code,
    label: STATUTORY_LABELS[code] ?? label,
    group,
  })
}

function sortDeductionColumns(columns) {
  const rankedColumns = columns.map((column, index) => {
    const statutoryRank = STATUTORY_CODE_ORDER.indexOf(column.code)
    return { column, index, rank: statutoryRank === -1 ? STATUTORY_CODE_ORDER.length : statutoryRank }
  })
  rankedColumns.sort((left, right) => left.rank - right.rank || left.index - right.index)
  return rankedColumns.map((ranked) => ranked.column)
}

function collectLineColumns(items) {
  const earningColumns = []
  const deductionColumns = []
  const seenKeys = new Set()
  for (const item of items) {
    const { earnings, deductions } = splitItemLines(item)
    for (const line of earnings) {
      if (line.category === 'basic') continue
      addLineColumn(earningColumns, seenKeys, 'earning', line)
    }
    for (const line of deductions) addLineColumn(deductionColumns, seenKeys, 'deduction', line)
  }
  return { earningColumns, deductionColumns: sortDeductionColumns(deductionColumns) }
}

function toColumnDescriptor(lineColumn) {
  return { key: lineColumn.key, label: lineColumn.label, group: 'amount' }
}

export function buildPayrollRegisterColumns(items) {
  if (!Array.isArray(items) || items.length === 0) return []
  const { earningColumns, deductionColumns } = collectLineColumns(items)
  return [
    EMPLOYEE_COLUMN,
    FIXED_AMOUNT_COLUMNS.basic_pay,
    ...earningColumns.map(toColumnDescriptor),
    FIXED_AMOUNT_COLUMNS.gross_pay,
    ...deductionColumns.map(toColumnDescriptor),
    FIXED_AMOUNT_COLUMNS.deductions_total,
    FIXED_AMOUNT_COLUMNS.net_pay,
    SIGNATURE_COLUMN,
  ]
}

function buildItemCells(item) {
  const cells = {
    basic_pay: toAmount(item?.basic_pay),
    gross_pay: toAmount(item?.gross_pay),
    deductions_total: toAmount(item?.deductions_total),
    net_pay: toAmount(item?.net_pay),
  }
  const { earnings, deductions } = splitItemLines(item)
  for (const line of earnings) {
    if (line.category === 'basic') continue
    const columnKey = `earning:${line.code || line.name}`
    cells[columnKey] = toAmount(cells[columnKey]) + toAmount(line.amount)
  }
  for (const line of deductions) {
    const columnKey = `deduction:${line.code || line.name}`
    cells[columnKey] = toAmount(cells[columnKey]) + toAmount(line.amount)
  }
  return cells
}

function addAmounts(target, source) {
  for (const [cellKey, cellValue] of Object.entries(source)) {
    target[cellKey] = toAmount(target[cellKey]) + toAmount(cellValue)
  }
  return target
}

function buildEmployerTotals(items) {
  const totalsByCode = {}
  for (const item of items) {
    const { deductions } = splitItemLines(item)
    for (const line of deductions) {
      if (line.employer_amount === null || line.employer_amount === undefined) continue
      totalsByCode[line.code] = toAmount(totalsByCode[line.code]) + toAmount(line.employer_amount)
    }
  }
  const codes = Object.keys(totalsByCode).sort((left, right) => rankStatutoryCode(left) - rankStatutoryCode(right) || left.localeCompare(right))
  const employerTotals = codes.map((code) => ({
    key: `employer:${code}`,
    code,
    label: STATUTORY_LABELS[code] ?? code,
    amount: totalsByCode[code],
  }))
  const employerTotal = employerTotals.reduce((runningTotal, entry) => runningTotal + entry.amount, 0)
  return { employerTotals, employerTotal }
}

function rankStatutoryCode(code) {
  const rank = STATUTORY_CODE_ORDER.indexOf(code)
  return rank === -1 ? STATUTORY_CODE_ORDER.length : rank
}

export function buildPayrollRegister(items) {
  const itemList = Array.isArray(items) ? items : []
  const columns = buildPayrollRegisterColumns(itemList)
  const totals = { basic_pay: 0, gross_pay: 0, deductions_total: 0, net_pay: 0 }
  const rows = itemList.map((item, itemIndex) => {
    const cells = buildItemCells(item)
    addAmounts(totals, cells)
    return {
      key: `payroll-item-${item?.id ?? itemIndex}`,
      id: item?.id ?? null,
      employee_no: item?.employee_no ?? '',
      employee_name: item?.employee_name ?? '',
      cells,
    }
  })
  const { employerTotals, employerTotal } = buildEmployerTotals(itemList)
  return { columns, rows, totals, employerTotals, employerTotal }
}
