import { describe, it, expect } from 'vitest'
import {
  DASHBOARD_ACCOUNTING_ROLES,
  DASHBOARD_ATTENDANCE_ROLES,
  DASHBOARD_COLLECTIONS_ROLES,
  DASHBOARD_ENROLLMENT_ROLES,
  DISBURSEMENT_APPROVER_ROLES,
  STATUTORY_TABLE_ACTIVATOR_ROLES,
  HR_ROLES,
  PERIOD_ADMIN_ROLES,
  ROUTE_ROLES,
} from '@/routeRoles.js'
import { ACCOUNTANT_ROLE, EMPLOYEE_ROLES, TEACHER_ROLE } from '@/utils/roleAccess.js'
import {
  ASSESSMENTS_ROUTE_NAME,
  ATTENDANCE_RECORDS_ROUTE_NAME,
  ATTENDANCE_TODAY_ROUTE_NAME,
  BANK_DEPOSITS_ROUTE_NAME,
  BANK_DEPOSIT_DETAIL_ROUTE_NAME,
  CHART_OF_ACCOUNTS_ROUTE_NAME,
  CLASS_LIST_ROUTE_NAME,
  CLASS_RECORD_ROUTE_NAME,
  CLASS_SCHEDULES_ROUTE_NAME,
  CLOSEOUTS_ROUTE_NAME,
  CLOSEOUT_DETAIL_ROUTE_NAME,
  DASHBOARD_ROUTE_NAME,
  DAY_END_ROUTE_NAME,
  GENERAL_LEDGER_ROUTE_NAME,
  GOVERNMENT_CLAIMS_ROUTE_NAME,
  GOVERNMENT_CLAIM_DETAIL_ROUTE_NAME,
  GOVERNMENT_RECEIVABLES_ROUTE_NAME,
  PAYEES_ROUTE_NAME,
  DISBURSEMENT_VOUCHERS_ROUTE_NAME,
  DISBURSEMENT_VOUCHER_CREATE_ROUTE_NAME,
  DISBURSEMENT_VOUCHER_DETAIL_ROUTE_NAME,
  DISBURSEMENT_VOUCHER_EDIT_ROUTE_NAME,
  CHECK_REGISTER_ROUTE_NAME,
  ACCOUNTING_PERIODS_ROUTE_NAME,
  JOURNAL_ENTRIES_ROUTE_NAME,
  JOURNAL_ENTRY_CREATE_ROUTE_NAME,
  JOURNAL_ENTRY_DETAIL_ROUTE_NAME,
  JOURNAL_ENTRY_EDIT_ROUTE_NAME,
  MY_CLASSES_ROUTE_NAME,
  NOT_FOUND_ROUTE_NAME,
  PAYMENTS_ROUTE_NAME,
  PAYMENT_RECEIPT_ROUTE_NAME,
  POSTING_SETTINGS_ROUTE_NAME,
  TRIAL_BALANCE_ROUTE_NAME,
  INCOME_STATEMENT_ROUTE_NAME,
  BALANCE_SHEET_ROUTE_NAME,
  AR_AGING_ROUTE_NAME,
  ROOMS_ROUTE_NAME,
  REPORT_CARD_ROUTE_NAME,
  CLASS_REPORTS_ROUTE_NAME,
  PARENTS_ROUTE_NAME,
  RFID_CARDS_ROUTE_NAME,
  ROOT_ROUTE_NAME,
  SECTION_REPORT_CARDS_ROUTE_NAME,
  STATEMENT_OF_ACCOUNT_ROUTE_NAME,
  STUDENT_LEDGER_ROUTE_NAME,
  MISSING_REQUIREMENTS_ROUTE_NAME,
  REQUIREMENT_TYPES_ROUTE_NAME,
  DEPARTMENTS_ROUTE_NAME,
  EMPLOYEES_ROUTE_NAME,
  EMPLOYEE_DETAIL_ROUTE_NAME,
  EXPIRING_CONTRACTS_ROUTE_NAME,
  STATUTORY_TABLES_ROUTE_NAME,
  STATUTORY_TABLE_VERSION_ROUTE_NAME,
  PAY_SCHEDULES_ROUTE_NAME,
  PAY_ITEM_TYPES_ROUTE_NAME,
  PAYROLL_ENGINE_ROUTE_NAME,
  PAYROLL_RUN_PAYSLIPS_ROUTE_NAME,
  PAYROLL_RUN_REGISTER_ROUTE_NAME,
  HR_DOCUMENT_TYPES_ROUTE_NAME,
  POSITIONS_ROUTE_NAME,
  USER_ACCOUNTS_ROUTE_NAME,
} from '@/routeNames.js'

const GRADING_ROUTES = [
  CLASS_RECORD_ROUTE_NAME,
  CLASS_REPORTS_ROUTE_NAME,
  REPORT_CARD_ROUTE_NAME,
  SECTION_REPORT_CARDS_ROUTE_NAME,
]
const TEACHER_FRIENDLY_ROUTES = [
  ROOT_ROUTE_NAME,
  DASHBOARD_ROUTE_NAME,
  NOT_FOUND_ROUTE_NAME,
  MY_CLASSES_ROUTE_NAME,
  CLASS_LIST_ROUTE_NAME,
  ...GRADING_ROUTES,
]

const BILLING_READ_ROUTES = [
  ASSESSMENTS_ROUTE_NAME,
  STATEMENT_OF_ACCOUNT_ROUTE_NAME,
  PAYMENTS_ROUTE_NAME,
  STUDENT_LEDGER_ROUTE_NAME,
  PAYMENT_RECEIPT_ROUTE_NAME,
]
const ACCOUNTING_ROUTES = [
  CHART_OF_ACCOUNTS_ROUTE_NAME,
  JOURNAL_ENTRIES_ROUTE_NAME,
  JOURNAL_ENTRY_CREATE_ROUTE_NAME,
  JOURNAL_ENTRY_DETAIL_ROUTE_NAME,
  JOURNAL_ENTRY_EDIT_ROUTE_NAME,
  GENERAL_LEDGER_ROUTE_NAME,
  CLOSEOUTS_ROUTE_NAME,
  CLOSEOUT_DETAIL_ROUTE_NAME,
  BANK_DEPOSITS_ROUTE_NAME,
  BANK_DEPOSIT_DETAIL_ROUTE_NAME,
  GOVERNMENT_CLAIMS_ROUTE_NAME,
  GOVERNMENT_CLAIM_DETAIL_ROUTE_NAME,
  POSTING_SETTINGS_ROUTE_NAME,
  TRIAL_BALANCE_ROUTE_NAME,
  INCOME_STATEMENT_ROUTE_NAME,
  BALANCE_SHEET_ROUTE_NAME,
  AR_AGING_ROUTE_NAME,
  GOVERNMENT_RECEIVABLES_ROUTE_NAME,
  PAYEES_ROUTE_NAME,
  DISBURSEMENT_VOUCHERS_ROUTE_NAME,
  DISBURSEMENT_VOUCHER_CREATE_ROUTE_NAME,
  DISBURSEMENT_VOUCHER_DETAIL_ROUTE_NAME,
  DISBURSEMENT_VOUCHER_EDIT_ROUTE_NAME,
  CHECK_REGISTER_ROUTE_NAME,
  ACCOUNTING_PERIODS_ROUTE_NAME,
]
const REPORT_ROUTES = [
  TRIAL_BALANCE_ROUTE_NAME,
  INCOME_STATEMENT_ROUTE_NAME,
  BALANCE_SHEET_ROUTE_NAME,
  AR_AGING_ROUTE_NAME,
]
const ACCOUNTANT_ROUTES = [ROOT_ROUTE_NAME, DASHBOARD_ROUTE_NAME, NOT_FOUND_ROUTE_NAME, ...ACCOUNTING_ROUTES, ...BILLING_READ_ROUTES]

describe('ROUTE_ROLES', () => {
  it('lets every employee role open Root and NotFound', () => {
    expect(ROUTE_ROLES[ROOT_ROUTE_NAME]).toEqual(EMPLOYEE_ROLES)
    expect(ROUTE_ROLES[NOT_FOUND_ROUTE_NAME]).toEqual(EMPLOYEE_ROLES)
  })

  it('gives the Dashboard to every employee role', () => {
    expect(ROUTE_ROLES[DASHBOARD_ROUTE_NAME]).toEqual(EMPLOYEE_ROLES)
    expect(ROUTE_ROLES[DASHBOARD_ROUTE_NAME]).not.toContain('student')
    expect(ROUTE_ROLES[DASHBOARD_ROUTE_NAME]).not.toContain('parent')
  })

  it('declares the four dashboard group role lists', () => {
    expect(DASHBOARD_ATTENDANCE_ROLES).toEqual(['admin', 'registrar', 'teacher'])
    expect(DASHBOARD_ENROLLMENT_ROLES).toEqual(['admin', 'registrar'])
    expect(DASHBOARD_COLLECTIONS_ROLES).toEqual(['admin', 'cashier', 'accountant'])
    expect(DASHBOARD_ACCOUNTING_ROLES).toEqual(['admin', 'accountant'])
  })

  it('gives My classes and the class list to admin, registrar and teacher', () => {
    expect(ROUTE_ROLES[MY_CLASSES_ROUTE_NAME]).toEqual(['admin', 'registrar', 'teacher'])
    expect(ROUTE_ROLES[CLASS_LIST_ROUTE_NAME]).toEqual(['admin', 'registrar', 'teacher'])
  })

  it('keeps the cashier out of My classes and the class list', () => {
    expect(ROUTE_ROLES[MY_CLASSES_ROUTE_NAME]).not.toContain('cashier')
    expect(ROUTE_ROLES[CLASS_LIST_ROUTE_NAME]).not.toContain('cashier')
  })

  it('gives the class record and report card routes to admin, registrar and teacher, never the cashier', () => {
    for (const routeName of GRADING_ROUTES) {
      expect(ROUTE_ROLES[routeName]).toEqual(['admin', 'registrar', 'teacher'])
      expect(ROUTE_ROLES[routeName]).not.toContain('cashier')
    }
  })

  it('keeps teacher out of every other route', () => {
    const otherRouteNames = Object.keys(ROUTE_ROLES).filter((routeName) => !TEACHER_FRIENDLY_ROUTES.includes(routeName))
    for (const routeName of otherRouteNames) {
      expect(ROUTE_ROLES[routeName]).not.toContain(TEACHER_ROLE)
    }
  })

  it('limits the disbursement approver to admin', () => {
    expect(DISBURSEMENT_APPROVER_ROLES).toEqual(['admin'])
  })

  it('limits the period admin actions to admin', () => {
    expect(PERIOD_ADMIN_ROLES).toEqual(['admin'])
  })

  it('limits Rooms to admin', () => {
    expect(ROUTE_ROLES[ROOMS_ROUTE_NAME]).toEqual(['admin'])
  })

  it('limits Class schedules to admin and registrar', () => {
    expect(ROUTE_ROLES[CLASS_SCHEDULES_ROUTE_NAME]).toEqual(['admin', 'registrar'])
  })

  it('gives Day-end to admin and cashier only', () => {
    expect(ROUTE_ROLES[DAY_END_ROUTE_NAME]).toEqual(['admin', 'cashier'])
    expect(ROUTE_ROLES[DAY_END_ROUTE_NAME]).not.toContain('registrar')
    expect(ROUTE_ROLES[DAY_END_ROUTE_NAME]).not.toContain('accountant')
    expect(ROUTE_ROLES[DAY_END_ROUTE_NAME]).not.toContain('teacher')
  })

  it('limits the chart of accounts to admin and accountant', () => {
    expect(ROUTE_ROLES[CHART_OF_ACCOUNTS_ROUTE_NAME]).toEqual(['admin', 'accountant'])
  })

  it('limits Posting settings to admin and accountant', () => {
    expect(ROUTE_ROLES[POSTING_SETTINGS_ROUTE_NAME]).toEqual(['admin', 'accountant'])
    expect(ROUTE_ROLES[POSTING_SETTINGS_ROUTE_NAME]).not.toContain('registrar')
    expect(ROUTE_ROLES[POSTING_SETTINGS_ROUTE_NAME]).not.toContain('cashier')
    expect(ROUTE_ROLES[POSTING_SETTINGS_ROUTE_NAME]).not.toContain('teacher')
  })

  it('limits the journal and general ledger routes to admin and accountant', () => {
    for (const routeName of ACCOUNTING_ROUTES) {
      expect(ROUTE_ROLES[routeName]).toEqual(['admin', 'accountant'])
      expect(ROUTE_ROLES[routeName]).not.toContain('registrar')
      expect(ROUTE_ROLES[routeName]).not.toContain('cashier')
      expect(ROUTE_ROLES[routeName]).not.toContain('teacher')
    }
  })

  it('limits the four report routes to admin and accountant', () => {
    for (const routeName of REPORT_ROUTES) {
      expect(ROUTE_ROLES[routeName]).toEqual(['admin', 'accountant'])
      expect(ROUTE_ROLES[routeName]).not.toContain('registrar')
      expect(ROUTE_ROLES[routeName]).not.toContain('cashier')
      expect(ROUTE_ROLES[routeName]).not.toContain('teacher')
    }
  })

  it('gives the five read-only Billing routes to admin, registrar, cashier and accountant', () => {
    for (const routeName of BILLING_READ_ROUTES) {
      expect(ROUTE_ROLES[routeName]).toEqual(['admin', 'registrar', 'cashier', 'accountant'])
    }
  })

  it('keeps accountant out of every other route, Payment holds included', () => {
    const otherRouteNames = Object.keys(ROUTE_ROLES).filter((routeName) => !ACCOUNTANT_ROUTES.includes(routeName))
    expect(otherRouteNames).toContain('PaymentHolds')
    for (const routeName of otherRouteNames) {
      expect(ROUTE_ROLES[routeName]).not.toContain(ACCOUNTANT_ROLE)
    }
  })

  it('limits the HR routes to admin and hr', () => {
    const hrRouteNames = [
      EMPLOYEES_ROUTE_NAME,
      EMPLOYEE_DETAIL_ROUTE_NAME,
      DEPARTMENTS_ROUTE_NAME,
      POSITIONS_ROUTE_NAME,
      HR_DOCUMENT_TYPES_ROUTE_NAME,
      EXPIRING_CONTRACTS_ROUTE_NAME,
      STATUTORY_TABLES_ROUTE_NAME,
      STATUTORY_TABLE_VERSION_ROUTE_NAME,
      PAY_SCHEDULES_ROUTE_NAME,
      PAY_ITEM_TYPES_ROUTE_NAME,
      PAYROLL_ENGINE_ROUTE_NAME,
      PAYROLL_RUN_PAYSLIPS_ROUTE_NAME,
      PAYROLL_RUN_REGISTER_ROUTE_NAME,
    ]
    expect(HR_ROLES).toEqual(['admin', 'hr'])
    for (const routeName of hrRouteNames) {
      expect(ROUTE_ROLES[routeName]).toEqual(['admin', 'hr'])
    }
  })

  it('limits the statutory table routes to admin and hr', () => {
    for (const routeName of [STATUTORY_TABLES_ROUTE_NAME, STATUTORY_TABLE_VERSION_ROUTE_NAME]) {
      expect(ROUTE_ROLES[routeName]).toEqual(['admin', 'hr'])
      for (const otherRole of ['registrar', 'cashier', 'accountant', 'teacher']) {
        expect(ROUTE_ROLES[routeName]).not.toContain(otherRole)
      }
    }
  })

  it('limits the pay setup routes to admin and hr', () => {
    for (const routeName of [PAY_SCHEDULES_ROUTE_NAME, PAY_ITEM_TYPES_ROUTE_NAME]) {
      expect(ROUTE_ROLES[routeName]).toEqual(['admin', 'hr'])
      for (const otherRole of ['registrar', 'cashier', 'accountant', 'teacher']) {
        expect(ROUTE_ROLES[routeName]).not.toContain(otherRole)
      }
    }
  })

  it('limits statutory table activation to admin', () => {
    expect(STATUTORY_TABLE_ACTIVATOR_ROLES).toEqual(['admin'])
  })

  it('limits User accounts to admin', () => {
    expect(ROUTE_ROLES[USER_ACCOUNTS_ROUTE_NAME]).toEqual(['admin'])
  })

  it('gives RFID Cards to admin and registrar only', () => {
    expect(ROUTE_ROLES[RFID_CARDS_ROUTE_NAME]).toEqual(['admin', 'registrar'])
    for (const otherRole of ['cashier', 'teacher', 'accountant']) {
      expect(ROUTE_ROLES[RFID_CARDS_ROUTE_NAME]).not.toContain(otherRole)
    }
  })

  it('gives Parents to admin and registrar only', () => {
    expect(ROUTE_ROLES[PARENTS_ROUTE_NAME]).toEqual(['admin', 'registrar'])
    for (const otherRole of ['cashier', 'teacher', 'accountant']) {
      expect(ROUTE_ROLES[PARENTS_ROUTE_NAME]).not.toContain(otherRole)
    }
  })

  it('gives both Attendance pages to admin and registrar only', () => {
    for (const routeName of [ATTENDANCE_TODAY_ROUTE_NAME, ATTENDANCE_RECORDS_ROUTE_NAME]) {
      expect(ROUTE_ROLES[routeName]).toEqual(['admin', 'registrar'])
      for (const otherRole of ['cashier', 'teacher', 'accountant']) {
        expect(ROUTE_ROLES[routeName]).not.toContain(otherRole)
      }
    }
  })

  it('gives Missing requirements and Requirement types to admin and registrar only', () => {
    for (const routeName of [MISSING_REQUIREMENTS_ROUTE_NAME, REQUIREMENT_TYPES_ROUTE_NAME]) {
      expect(ROUTE_ROLES[routeName]).toEqual(['admin', 'registrar'])
      for (const otherRole of ['cashier', 'teacher', 'accountant']) {
        expect(ROUTE_ROLES[routeName]).not.toContain(otherRole)
      }
    }
  })
})
