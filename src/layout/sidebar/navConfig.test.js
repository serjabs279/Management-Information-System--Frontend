import { describe, it, expect } from 'vitest'
import { NAV_ITEMS, buildNavRows, listVisibleNavItems } from '@/layout/sidebar/navConfig.js'
import {
  ASSESSMENTS_ROUTE_NAME,
  ATTENDANCE_RECORDS_ROUTE_NAME,
  ATTENDANCE_TODAY_ROUTE_NAME,
  CHART_OF_ACCOUNTS_ROUTE_NAME,
  BANK_DEPOSITS_ROUTE_NAME,
  GOVERNMENT_CLAIMS_ROUTE_NAME,
  GOVERNMENT_RECEIVABLES_ROUTE_NAME,
  PAYEES_ROUTE_NAME,
  DISBURSEMENT_VOUCHERS_ROUTE_NAME,
  CHECK_REGISTER_ROUTE_NAME,
  ACCOUNTING_PERIODS_ROUTE_NAME,
  CLASS_SCHEDULES_ROUTE_NAME,
  CLOSEOUTS_ROUTE_NAME,
  DAY_END_ROUTE_NAME,
  CURRICULUM_ROUTE_NAME,
  DASHBOARD_ROUTE_NAME,
  ENROLLMENT_ROUTE_NAME,
  MISSING_REQUIREMENTS_ROUTE_NAME,
  REQUIREMENT_TYPES_ROUTE_NAME,
  EMPLOYEES_ROUTE_NAME,
  DEPARTMENTS_ROUTE_NAME,
  EXPIRING_CONTRACTS_ROUTE_NAME,
  PAYROLL_ENGINE_ROUTE_NAME,
  PAYROLL_RUNS_ROUTE_NAME,
  PAYROLL_ATTENDANCE_ROUTE_NAME,
  HR_DOCUMENT_TYPES_ROUTE_NAME,
  POSITIONS_ROUTE_NAME,
  USER_ACCOUNTS_ROUTE_NAME,
  GENERAL_LEDGER_ROUTE_NAME,
  JOURNAL_ENTRIES_ROUTE_NAME,
  MY_CLASSES_ROUTE_NAME,
  PAYMENTS_ROUTE_NAME,
  PAYMENT_HOLDS_ROUTE_NAME,
  PARENTS_ROUTE_NAME,
  RFID_CARDS_ROUTE_NAME,
  POSTING_SETTINGS_ROUTE_NAME,
  ROOMS_ROUTE_NAME,
  SECTIONS_ROUTE_NAME,
  AR_AGING_ROUTE_NAME,
  BALANCE_SHEET_ROUTE_NAME,
  INCOME_STATEMENT_ROUTE_NAME,
  TRIAL_BALANCE_ROUTE_NAME,
} from '@/routeNames.js'

const REPORT_ROUTE_NAMES = [
  TRIAL_BALANCE_ROUTE_NAME,
  INCOME_STATEMENT_ROUTE_NAME,
  BALANCE_SHEET_ROUTE_NAME,
  AR_AGING_ROUTE_NAME,
]

function listRouteNames(userRoles) {
  return listVisibleNavItems(NAV_ITEMS, userRoles).map((navItem) => navItem.routeName)
}

describe('listVisibleNavItems', () => {
  it('shows a teacher-only user the Dashboard and My classes', () => {
    const visibleItems = listVisibleNavItems(NAV_ITEMS, ['teacher'])
    expect(visibleItems.map((navItem) => navItem.routeName)).toEqual([DASHBOARD_ROUTE_NAME, MY_CLASSES_ROUTE_NAME])
    expect(buildNavRows(visibleItems).map((navRow) => navRow.key)).toEqual([
      'Dashboard',
      'heading-Academics',
      MY_CLASSES_ROUTE_NAME,
    ])
  })

  it('shows the Dashboard first to every employee role and to nobody else', () => {
    for (const employeeRole of ['admin', 'registrar', 'cashier', 'accountant', 'hr', 'teacher']) {
      expect(listRouteNames([employeeRole])[0]).toBe(DASHBOARD_ROUTE_NAME)
    }
    expect(listRouteNames(['student'])).toEqual([])
  })

  it('keeps the registrar menu unchanged when the user is also a teacher', () => {
    expect(listRouteNames(['registrar', 'teacher'])).toEqual(listRouteNames(['registrar']))
    expect(listRouteNames(['registrar']).length).toBeGreaterThan(0)
  })

  it('adds only My classes to the cashier menu when the user is also a teacher', () => {
    const cashierRouteNames = listRouteNames(['cashier'])
    expect(cashierRouteNames.length).toBeGreaterThan(0)
    expect(listRouteNames(['cashier', 'teacher']).filter((routeName) => routeName !== MY_CLASSES_ROUTE_NAME)).toEqual(cashierRouteNames)
    expect(listRouteNames(['cashier', 'teacher'])).toContain(MY_CLASSES_ROUTE_NAME)
  })

  it('puts Rooms right after Sections in Setup, for admin only', () => {
    const sectionsIndex = NAV_ITEMS.findIndex((navItem) => navItem.routeName === SECTIONS_ROUTE_NAME)
    const roomsItem = NAV_ITEMS[sectionsIndex + 1]
    expect(roomsItem.routeName).toBe(ROOMS_ROUTE_NAME)
    expect(roomsItem.group).toBe('Setup')
    expect(listRouteNames(['admin'])).toContain(ROOMS_ROUTE_NAME)
    expect(listRouteNames(['registrar'])).not.toContain(ROOMS_ROUTE_NAME)
  })

  it('puts Class schedules right after Curriculum in Academics, for admin and registrar', () => {
    const curriculumIndex = NAV_ITEMS.findIndex((navItem) => navItem.routeName === CURRICULUM_ROUTE_NAME)
    const classSchedulesItem = NAV_ITEMS[curriculumIndex + 1]
    expect(classSchedulesItem.routeName).toBe(CLASS_SCHEDULES_ROUTE_NAME)
    expect(classSchedulesItem.group).toBe('Academics')
    expect(listRouteNames(['admin'])).toContain(CLASS_SCHEDULES_ROUTE_NAME)
    expect(listRouteNames(['registrar'])).toContain(CLASS_SCHEDULES_ROUTE_NAME)
    expect(listRouteNames(['cashier'])).not.toContain(CLASS_SCHEDULES_ROUTE_NAME)
    expect(listRouteNames(['teacher'])).not.toContain(CLASS_SCHEDULES_ROUTE_NAME)
  })

  it('puts My classes right after Class schedules in Academics, for admin, registrar and teacher', () => {
    const classSchedulesIndex = NAV_ITEMS.findIndex((navItem) => navItem.routeName === CLASS_SCHEDULES_ROUTE_NAME)
    const myClassesItem = NAV_ITEMS[classSchedulesIndex + 1]
    expect(myClassesItem.routeName).toBe(MY_CLASSES_ROUTE_NAME)
    expect(myClassesItem.group).toBe('Academics')
    expect(listRouteNames(['admin'])).toContain(MY_CLASSES_ROUTE_NAME)
    expect(listRouteNames(['registrar'])).toContain(MY_CLASSES_ROUTE_NAME)
    expect(listRouteNames(['teacher'])).toContain(MY_CLASSES_ROUTE_NAME)
    expect(listRouteNames(['cashier'])).not.toContain(MY_CLASSES_ROUTE_NAME)
  })

  it('keeps RFID Cards under People after User accounts, for admin and registrar', () => {
    const employeesIndex = NAV_ITEMS.findIndex((navItem) => navItem.routeName === USER_ACCOUNTS_ROUTE_NAME)
    const rfidCardsItem = NAV_ITEMS[employeesIndex + 1]
    expect(rfidCardsItem.routeName).toBe(RFID_CARDS_ROUTE_NAME)
    expect(rfidCardsItem.group).toBe('People')
    expect(listRouteNames(['admin'])).toContain(RFID_CARDS_ROUTE_NAME)
    expect(listRouteNames(['registrar'])).toContain(RFID_CARDS_ROUTE_NAME)
    for (const otherRole of ['cashier', 'teacher', 'accountant']) {
      expect(listRouteNames([otherRole])).not.toContain(RFID_CARDS_ROUTE_NAME)
    }
  })

  it('puts Parents under People right after RFID Cards, for admin and registrar', () => {
    const rfidIndex = NAV_ITEMS.findIndex((navItem) => navItem.routeName === RFID_CARDS_ROUTE_NAME)
    const parentsItem = NAV_ITEMS[rfidIndex + 1]
    expect(parentsItem.routeName).toBe(PARENTS_ROUTE_NAME)
    expect(parentsItem.group).toBe('People')
    expect(listRouteNames(['admin'])).toContain(PARENTS_ROUTE_NAME)
    expect(listRouteNames(['registrar'])).toContain(PARENTS_ROUTE_NAME)
    for (const otherRole of ['cashier', 'teacher', 'accountant']) {
      expect(listRouteNames([otherRole])).not.toContain(PARENTS_ROUTE_NAME)
    }
  })

  it('returns an empty list for non-array items', () => {
    expect(listVisibleNavItems(null, ['admin'])).toEqual([])
    expect(listVisibleNavItems(undefined, ['admin'])).toEqual([])
  })

  it('puts the HR group after Parents for admin and hr only', () => {
    const parentsIndex = NAV_ITEMS.findIndex((navItem) => navItem.routeName === PARENTS_ROUTE_NAME)
    const hrItems = NAV_ITEMS.slice(parentsIndex + 1, parentsIndex + 6)
    expect(hrItems.map((navItem) => navItem.routeName)).toEqual([
      EMPLOYEES_ROUTE_NAME,
      DEPARTMENTS_ROUTE_NAME,
      POSITIONS_ROUTE_NAME,
      HR_DOCUMENT_TYPES_ROUTE_NAME,
      EXPIRING_CONTRACTS_ROUTE_NAME,
    ])
    expect(hrItems.every((navItem) => navItem.group === 'HR')).toBe(true)
    for (const hrRole of ['admin', 'hr']) {
      expect(listRouteNames([hrRole])).toContain(EMPLOYEES_ROUTE_NAME)
    }
    for (const otherRole of ['registrar', 'cashier', 'accountant', 'teacher']) {
      expect(listRouteNames([otherRole])).not.toContain(EMPLOYEES_ROUTE_NAME)
    }
  })

  it('shows an hr-only user the Dashboard and the HR group', () => {
    expect(listRouteNames(['hr'])).toEqual([
      DASHBOARD_ROUTE_NAME,
      EMPLOYEES_ROUTE_NAME,
      DEPARTMENTS_ROUTE_NAME,
      POSITIONS_ROUTE_NAME,
      HR_DOCUMENT_TYPES_ROUTE_NAME,
      EXPIRING_CONTRACTS_ROUTE_NAME,
      PAYROLL_ENGINE_ROUTE_NAME,
      PAYROLL_RUNS_ROUTE_NAME,
      PAYROLL_ATTENDANCE_ROUTE_NAME,
    ])
  })

  it('puts the Payroll group right after the HR group, for admin and hr only', () => {
    const expiringIndex = NAV_ITEMS.findIndex((navItem) => navItem.routeName === EXPIRING_CONTRACTS_ROUTE_NAME)
    const payrollItem = NAV_ITEMS[expiringIndex + 1]
    expect(payrollItem.routeName).toBe(PAYROLL_ENGINE_ROUTE_NAME)
    expect(payrollItem.group).toBe('Payroll')
    expect(NAV_ITEMS[expiringIndex + 2].routeName).toBe(PAYROLL_RUNS_ROUTE_NAME)
    expect(NAV_ITEMS[expiringIndex + 2].group).toBe('Payroll')
    expect(NAV_ITEMS[expiringIndex + 3].routeName).toBe(PAYROLL_ATTENDANCE_ROUTE_NAME)
    expect(NAV_ITEMS[expiringIndex + 3].group).toBe('Payroll')
    expect(NAV_ITEMS[expiringIndex + 4].routeName).toBe(ATTENDANCE_TODAY_ROUTE_NAME)
    const payrollRouteNames = [PAYROLL_ENGINE_ROUTE_NAME, PAYROLL_RUNS_ROUTE_NAME, PAYROLL_ATTENDANCE_ROUTE_NAME]
    for (const payrollRole of ['admin', 'hr']) {
      for (const routeName of payrollRouteNames) expect(listRouteNames([payrollRole])).toContain(routeName)
    }
    for (const otherRole of ['registrar', 'cashier', 'accountant', 'teacher']) {
      for (const routeName of payrollRouteNames) expect(listRouteNames([otherRole])).not.toContain(routeName)
    }
  })

  it('ends with the Accounting block after Payment holds', () => {
    const accountingItems = NAV_ITEMS.slice(-16)
    expect(accountingItems.map((navItem) => navItem.routeName)).toEqual([
      CHART_OF_ACCOUNTS_ROUTE_NAME,
      JOURNAL_ENTRIES_ROUTE_NAME,
      GENERAL_LEDGER_ROUTE_NAME,
      CLOSEOUTS_ROUTE_NAME,
      BANK_DEPOSITS_ROUTE_NAME,
      GOVERNMENT_CLAIMS_ROUTE_NAME,
      PAYEES_ROUTE_NAME,
      DISBURSEMENT_VOUCHERS_ROUTE_NAME,
      POSTING_SETTINGS_ROUTE_NAME,
      TRIAL_BALANCE_ROUTE_NAME,
      INCOME_STATEMENT_ROUTE_NAME,
      BALANCE_SHEET_ROUTE_NAME,
      AR_AGING_ROUTE_NAME,
      GOVERNMENT_RECEIVABLES_ROUTE_NAME,
      CHECK_REGISTER_ROUTE_NAME,
      ACCOUNTING_PERIODS_ROUTE_NAME,
    ])
    expect(accountingItems.every((navItem) => navItem.group === 'Accounting')).toBe(true)
    expect(NAV_ITEMS[NAV_ITEMS.length - 17].routeName).toBe(PAYMENT_HOLDS_ROUTE_NAME)
  })

  it('shows Journal entries and General ledger to admin and accountant only', () => {
    for (const routeName of [JOURNAL_ENTRIES_ROUTE_NAME, GENERAL_LEDGER_ROUTE_NAME, CHART_OF_ACCOUNTS_ROUTE_NAME]) {
      expect(listRouteNames(['admin'])).toContain(routeName)
      expect(listRouteNames(['accountant'])).toContain(routeName)
      expect(listRouteNames(['registrar'])).not.toContain(routeName)
      expect(listRouteNames(['cashier'])).not.toContain(routeName)
      expect(listRouteNames(['teacher'])).not.toContain(routeName)
    }
  })

  it('shows Posting settings to admin and accountant only', () => {
    expect(listRouteNames(['admin'])).toContain(POSTING_SETTINGS_ROUTE_NAME)
    expect(listRouteNames(['accountant'])).toContain(POSTING_SETTINGS_ROUTE_NAME)
    expect(listRouteNames(['registrar'])).not.toContain(POSTING_SETTINGS_ROUTE_NAME)
    expect(listRouteNames(['cashier'])).not.toContain(POSTING_SETTINGS_ROUTE_NAME)
    expect(listRouteNames(['teacher'])).not.toContain(POSTING_SETTINGS_ROUTE_NAME)
    expect(listRouteNames(['registrar', 'teacher'])).not.toContain(POSTING_SETTINGS_ROUTE_NAME)
  })

  it('shows Government claims and Government receivables to admin and accountant only', () => {
    for (const routeName of [GOVERNMENT_CLAIMS_ROUTE_NAME, GOVERNMENT_RECEIVABLES_ROUTE_NAME]) {
      expect(listRouteNames(['admin'])).toContain(routeName)
      expect(listRouteNames(['accountant'])).toContain(routeName)
      expect(listRouteNames(['registrar'])).not.toContain(routeName)
      expect(listRouteNames(['cashier'])).not.toContain(routeName)
      expect(listRouteNames(['teacher'])).not.toContain(routeName)
      expect(listRouteNames(['registrar', 'cashier'])).not.toContain(routeName)
    }
  })

  it('shows Payees, Disbursements and Check register to admin and accountant only', () => {
    for (const routeName of [PAYEES_ROUTE_NAME, DISBURSEMENT_VOUCHERS_ROUTE_NAME, CHECK_REGISTER_ROUTE_NAME]) {
      expect(listRouteNames(['admin'])).toContain(routeName)
      expect(listRouteNames(['accountant'])).toContain(routeName)
      expect(listRouteNames(['registrar'])).not.toContain(routeName)
      expect(listRouteNames(['cashier'])).not.toContain(routeName)
      expect(listRouteNames(['teacher'])).not.toContain(routeName)
      expect(listRouteNames(['registrar', 'cashier'])).not.toContain(routeName)
    }
  })

  it('shows Periods to admin and accountant only', () => {
    expect(listRouteNames(['admin'])).toContain(ACCOUNTING_PERIODS_ROUTE_NAME)
    expect(listRouteNames(['accountant'])).toContain(ACCOUNTING_PERIODS_ROUTE_NAME)
    for (const otherRole of ['registrar', 'cashier', 'teacher']) {
      expect(listRouteNames([otherRole])).not.toContain(ACCOUNTING_PERIODS_ROUTE_NAME)
    }
  })

  it('shows the four report items to admin and accountant only', () => {
    for (const routeName of REPORT_ROUTE_NAMES) {
      expect(listRouteNames(['admin'])).toContain(routeName)
      expect(listRouteNames(['accountant'])).toContain(routeName)
      expect(listRouteNames(['registrar'])).not.toContain(routeName)
      expect(listRouteNames(['cashier'])).not.toContain(routeName)
      expect(listRouteNames(['teacher'])).not.toContain(routeName)
      expect(listRouteNames(['registrar', 'teacher'])).not.toContain(routeName)
    }
  })

  it('shows an accountant-only user Billing reads and the Accounting group', () => {
    const visibleItems = listVisibleNavItems(NAV_ITEMS, ['accountant'])
    expect(visibleItems.map((navItem) => navItem.routeName)).toEqual([
      DASHBOARD_ROUTE_NAME,
      ASSESSMENTS_ROUTE_NAME,
      PAYMENTS_ROUTE_NAME,
      CHART_OF_ACCOUNTS_ROUTE_NAME,
      JOURNAL_ENTRIES_ROUTE_NAME,
      GENERAL_LEDGER_ROUTE_NAME,
      CLOSEOUTS_ROUTE_NAME,
      BANK_DEPOSITS_ROUTE_NAME,
      GOVERNMENT_CLAIMS_ROUTE_NAME,
      PAYEES_ROUTE_NAME,
      DISBURSEMENT_VOUCHERS_ROUTE_NAME,
      POSTING_SETTINGS_ROUTE_NAME,
      TRIAL_BALANCE_ROUTE_NAME,
      INCOME_STATEMENT_ROUTE_NAME,
      BALANCE_SHEET_ROUTE_NAME,
      AR_AGING_ROUTE_NAME,
      GOVERNMENT_RECEIVABLES_ROUTE_NAME,
      CHECK_REGISTER_ROUTE_NAME,
      ACCOUNTING_PERIODS_ROUTE_NAME,
    ])
    expect(buildNavRows(visibleItems).map((navRow) => navRow.key)).toEqual([
      'Dashboard',
      'heading-Billing',
      'Assessments',
      'Payments',
      'heading-Accounting',
      'ChartOfAccounts',
      'JournalEntries',
      'GeneralLedger',
      'Closeouts',
      'BankDeposits',
      'GovernmentClaims',
      'Payees',
      'DisbursementVouchers',
      'PostingSettings',
      'TrialBalance',
      'IncomeStatement',
      'BalanceSheet',
      'ArAging',
      'GovernmentReceivables',
      'CheckRegister',
      'AccountingPeriods',
    ])
  })

  it('puts Day-end right after Payments in Billing, for admin and cashier only', () => {
    const paymentsIndex = NAV_ITEMS.findIndex((navItem) => navItem.routeName === PAYMENTS_ROUTE_NAME)
    const dayEndItem = NAV_ITEMS[paymentsIndex + 1]
    expect(dayEndItem.routeName).toBe(DAY_END_ROUTE_NAME)
    expect(dayEndItem.group).toBe('Billing')
    expect(listRouteNames(['admin'])).toContain(DAY_END_ROUTE_NAME)
    expect(listRouteNames(['cashier'])).toContain(DAY_END_ROUTE_NAME)
    for (const otherRole of ['accountant', 'registrar', 'teacher']) {
      expect(listRouteNames([otherRole])).not.toContain(DAY_END_ROUTE_NAME)
    }
  })

  it('shows the Attendance group (Today, Records) to admin and registrar only', () => {
    const todayIndex = NAV_ITEMS.findIndex((navItem) => navItem.routeName === ATTENDANCE_TODAY_ROUTE_NAME)
    expect(NAV_ITEMS[todayIndex].group).toBe('Attendance')
    expect(NAV_ITEMS[todayIndex + 1].routeName).toBe(ATTENDANCE_RECORDS_ROUTE_NAME)
    expect(NAV_ITEMS[todayIndex + 1].group).toBe('Attendance')
    for (const allowedRole of ['admin', 'registrar']) {
      expect(listRouteNames([allowedRole])).toEqual(
        expect.arrayContaining([ATTENDANCE_TODAY_ROUTE_NAME, ATTENDANCE_RECORDS_ROUTE_NAME]),
      )
    }
    for (const otherRole of ['cashier', 'teacher', 'accountant']) {
      const visibleNames = listRouteNames([otherRole])
      expect(visibleNames).not.toContain(ATTENDANCE_TODAY_ROUTE_NAME)
      expect(visibleNames).not.toContain(ATTENDANCE_RECORDS_ROUTE_NAME)
    }
  })

  it('puts Missing requirements then Requirement types right after Enrollment in People, for admin and registrar only', () => {
    const enrollmentIndex = NAV_ITEMS.findIndex((navItem) => navItem.routeName === ENROLLMENT_ROUTE_NAME)
    expect(NAV_ITEMS[enrollmentIndex + 1].routeName).toBe(MISSING_REQUIREMENTS_ROUTE_NAME)
    expect(NAV_ITEMS[enrollmentIndex + 2].routeName).toBe(REQUIREMENT_TYPES_ROUTE_NAME)
    expect(NAV_ITEMS[enrollmentIndex + 1].group).toBe('People')
    expect(NAV_ITEMS[enrollmentIndex + 2].group).toBe('People')
    for (const allowedRole of ['admin', 'registrar']) {
      expect(listRouteNames([allowedRole])).toEqual(
        expect.arrayContaining([MISSING_REQUIREMENTS_ROUTE_NAME, REQUIREMENT_TYPES_ROUTE_NAME]),
      )
    }
    for (const otherRole of ['cashier', 'teacher', 'accountant']) {
      const visibleNames = listRouteNames([otherRole])
      expect(visibleNames).not.toContain(MISSING_REQUIREMENTS_ROUTE_NAME)
      expect(visibleNames).not.toContain(REQUIREMENT_TYPES_ROUTE_NAME)
    }
  })
})
