import { describe, it, expect } from 'vitest'
import {
  CREATE_PAYLOAD_KEYS,
  buildFormFromHrEmployee,
  buildHrEmployeePayPayload,
  buildHrEmployeePayload,
  createEmptyHrEmployeeForm,
  findHrEmployeeFormErrors,
  findHrEmployeePayErrors,
} from '@/utils/hrEmployeeForm.js'

const TODAY = '2026-12-11'

function buildValidForm(changes = {}) {
  return {
    ...createEmptyHrEmployeeForm(),
    last_name: 'Cruz',
    first_name: 'Ana',
    sex: 'female',
    employment_type: 'regular',
    hire_date: '2020-06-01',
    ...changes,
  }
}

describe('createEmptyHrEmployeeForm', () => {
  it('starts with blank selects, active status, false flags and blank sensitive keys', () => {
    const emptyForm = createEmptyHrEmployeeForm()
    expect(emptyForm.sex).toBe('')
    expect(emptyForm.employment_status).toBe('active')
    expect(emptyForm.is_substituted_filing).toBe(false)
    expect(emptyForm.tin).toBe('')
    expect(emptyForm.bank_account_no).toBe('')
    expect(emptyForm.has_stored_bank_account).toBe(false)
  })
})

describe('buildFormFromHrEmployee', () => {
  it('turns ids into strings, nulls into blanks and never prefills sensitive fields', () => {
    const employeeRecord = {
      last_name: 'Cruz',
      first_name: 'Ana',
      middle_name: null,
      department: { id: 3, name: 'Science' },
      position: null,
      employment_type: 'regular',
      employment_status: 'on_leave',
      tin: '•••-•••-789',
      bank_account_no: '••••1234',
      is_substituted_filing: true,
    }
    const editForm = buildFormFromHrEmployee(employeeRecord)
    expect(editForm.department_id).toBe('3')
    expect(editForm.position_id).toBe('')
    expect(editForm.middle_name).toBe('')
    expect(editForm.employment_status).toBe('on_leave')
    expect(editForm.tin).toBe('')
    expect(editForm.bank_account_no).toBe('')
    expect(editForm.has_stored_bank_account).toBe(true)
    expect(editForm.is_substituted_filing).toBe(true)
  })

  it('reports no stored bank account when the masked value is null', () => {
    expect(buildFormFromHrEmployee({ bank_account_no: null }).has_stored_bank_account).toBe(false)
  })
})

describe('findHrEmployeeFormErrors', () => {
  it('accepts a minimal valid form', () => {
    expect(findHrEmployeeFormErrors(buildValidForm(), TODAY)).toEqual({})
  })

  it('requires the names, sex, type and hire date', () => {
    const errors = findHrEmployeeFormErrors(createEmptyHrEmployeeForm(), TODAY)
    expect(Object.keys(errors).sort()).toEqual(['employment_type', 'first_name', 'hire_date', 'last_name', 'sex'])
  })

  it('refuses values one over the backend limits and accepts them at the limit', () => {
    const tooLong = buildValidForm({
      contact: '1'.repeat(21),
      personal_email: `${'a'.repeat(140)}@example.com`,
      emergency_contact_relationship: 'r'.repeat(51),
      emergency_contact_number: '1'.repeat(21),
      suffix: 's'.repeat(21),
    })
    const errors = findHrEmployeeFormErrors(tooLong, TODAY)
    expect(Object.keys(errors).sort()).toEqual([
      'contact',
      'emergency_contact_number',
      'emergency_contact_relationship',
      'personal_email',
      'suffix',
    ])
    const atLimit = buildValidForm({
      contact: '1'.repeat(20),
      personal_email: `${'a'.repeat(143)}@ex.com`,
      emergency_contact_relationship: 'r'.repeat(50),
      emergency_contact_number: '1'.repeat(20),
      suffix: 's'.repeat(20),
    })
    expect(atLimit.personal_email).toHaveLength(150)
    expect(findHrEmployeeFormErrors(atLimit, TODAY)).toEqual({})
  })

  it('checks the email shape', () => {
    expect(findHrEmployeeFormErrors(buildValidForm({ personal_email: 'not-an-email' }), TODAY)).toHaveProperty(
      'personal_email',
    )
    expect(findHrEmployeeFormErrors(buildValidForm({ personal_email: 'a@b.co' }), TODAY)).toEqual({})
  })

  it('accepts a birth date of yesterday and refuses today', () => {
    expect(findHrEmployeeFormErrors(buildValidForm({ birth_date: '2026-12-10' }), TODAY)).toEqual({})
    expect(findHrEmployeeFormErrors(buildValidForm({ birth_date: TODAY }), TODAY)).toHaveProperty('birth_date')
  })

  it('accepts a regularization date on the hire date and refuses the day before', () => {
    const sameDay = buildValidForm({ regularization_date: '2020-06-01' })
    const dayBefore = buildValidForm({ regularization_date: '2020-05-31' })
    expect(findHrEmployeeFormErrors(sameDay, TODAY)).toEqual({})
    expect(findHrEmployeeFormErrors(dayBefore, TODAY)).toHaveProperty('regularization_date')
  })

  it('requires a bank account only when paying by bank with none stored', () => {
    const bankForm = buildValidForm({ payment_method: 'bank' })
    expect(findHrEmployeeFormErrors(bankForm, TODAY)).toHaveProperty('bank_account_no')
    expect(findHrEmployeeFormErrors({ ...bankForm, bank_account_no: '123456' }, TODAY)).toEqual({})
    expect(findHrEmployeeFormErrors({ ...bankForm, has_stored_bank_account: true }, TODAY)).toEqual({})
    expect(findHrEmployeeFormErrors(buildValidForm({ payment_method: 'cash' }), TODAY)).toEqual({})
  })

  it('refuses a malformed or masked ID', () => {
    const errors = findHrEmployeeFormErrors(buildValidForm({ tin: '12345', sss_no: '•••••1234' }), TODAY)
    expect(Object.keys(errors).sort()).toEqual(['sss_no', 'tin'])
  })
})

describe('buildHrEmployeePayload', () => {
  it('converts ids to numbers and blanks to null', () => {
    const formValues = buildValidForm({ department_id: '3', position_id: '', middle_name: ' ', pay_basis: 'monthly' })
    const employeePayload = buildHrEmployeePayload(formValues, true)
    expect(employeePayload.department_id).toBe(3)
    expect(employeePayload.position_id).toBeNull()
    expect(employeePayload.middle_name).toBeNull()
    expect(employeePayload.birth_date).toBeNull()
    expect(employeePayload.pay_basis).toBe('monthly')
    expect(employeePayload.is_substituted_filing).toBe(false)
  })

  it('sends exactly the create keys on create', () => {
    const employeePayload = buildHrEmployeePayload(buildValidForm(), true)
    expect(Object.keys(employeePayload)).toEqual([...CREATE_PAYLOAD_KEYS])
  })

  it('adds only employment_status on update', () => {
    const employeePayload = buildHrEmployeePayload(buildValidForm({ employment_status: 'on_leave' }), false)
    expect(Object.keys(employeePayload)).toEqual([...CREATE_PAYLOAD_KEYS, 'employment_status'])
    expect(employeePayload.employment_status).toBe('on_leave')
  })

  it('leaves blank sensitive fields out and sends typed ones as digits', () => {
    const blankPayload = buildHrEmployeePayload(buildValidForm(), false)
    expect(blankPayload).not.toHaveProperty('tin')
    expect(blankPayload).not.toHaveProperty('bank_account_no')
    const typedPayload = buildHrEmployeePayload(buildValidForm({ tin: '123-456-789' }), false)
    expect(typedPayload.tin).toBe('123456789')
  })

  it('never sends employee_no, user_id, separation fields or the stored-bank flag', () => {
    const employeePayload = buildHrEmployeePayload(buildValidForm(), false)
    for (const forbiddenKey of ['employee_no', 'user_id', 'separation_date', 'has_stored_bank_account', 'current_rate']) {
      expect(employeePayload).not.toHaveProperty(forbiddenKey)
    }
  })
})

describe('findHrEmployeePayErrors', () => {
  it('ignores missing personal and employment fields', () => {
    expect(findHrEmployeePayErrors(createEmptyHrEmployeeForm())).toEqual({})
    expect(findHrEmployeePayErrors({ ...createEmptyHrEmployeeForm(), last_name: '', first_name: '', sex: '' })).toEqual({})
  })

  it('checks pay selects, bank account and typed sensitive fields', () => {
    const errors = findHrEmployeePayErrors({ ...createEmptyHrEmployeeForm(), pay_basis: 'weekly', payment_method: 'bank' })
    expect(Object.keys(errors).sort()).toEqual(['bank_account_no', 'pay_basis'])
    expect(findHrEmployeePayErrors({ ...createEmptyHrEmployeeForm(), payment_method: 'bank', has_stored_bank_account: true })).toEqual({})
    expect(findHrEmployeePayErrors({ ...createEmptyHrEmployeeForm(), tin: '12345' })).toHaveProperty('tin')
  })
})

describe('buildHrEmployeePayPayload', () => {
  it('sends only pay fields and omits a blank bank account', () => {
    const payPayload = buildHrEmployeePayPayload({ ...createEmptyHrEmployeeForm(), pay_basis: 'daily', payment_method: 'cash', bank_name: ' ', tin: '123-456-789' })
    expect(payPayload).toEqual({
      is_substituted_filing: false,
      is_minimum_wage_earner: false,
      pay_basis: 'daily',
      payment_method: 'cash',
      bank_name: null,
    })
  })

  it('sends a typed bank account as digits', () => {
    const payPayload = buildHrEmployeePayPayload({ ...createEmptyHrEmployeeForm(), payment_method: 'bank', bank_account_no: '1234 5678-9012' })
    expect(payPayload.bank_account_no).toBe('123456789012')
  })
})
