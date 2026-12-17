import {
  BANK_ACCOUNT_KEY,
  buildSensitivePayload,
  findSensitiveFieldError,
  stripIdSeparators,
} from '@/utils/governmentIdForm.js'
import {
  CIVIL_STATUS_OPTIONS,
  EMPLOYMENT_TYPE_OPTIONS,
  PAYMENT_METHOD_OPTIONS,
  PAY_BASIS_OPTIONS,
  SEX_OPTIONS,
} from '@/utils/hrEmployeeDisplay.js'
import { toIdText, toRecordId } from '@/utils/sectionForm.js'
import { SENSITIVE_FIELDS } from '@/utils/sensitiveFieldDisplay.js'

export const NAME_MAX_LENGTH = 100
export const SUFFIX_MAX_LENGTH = 20
export const ADDRESS_MAX_LENGTH = 500
export const CONTACT_MAX_LENGTH = 20
export const PERSONAL_EMAIL_MAX_LENGTH = 150
export const EMERGENCY_NAME_MAX_LENGTH = 150
export const EMERGENCY_RELATIONSHIP_MAX_LENGTH = 50
export const EMERGENCY_NUMBER_MAX_LENGTH = 20
export const BANK_NAME_MAX_LENGTH = 100

export const REQUIRED_MESSAGE = 'This field is required.'
export const CHOOSE_MESSAGE = 'Choose a value.'
export const EMAIL_MESSAGE = 'Enter a valid email address.'
export const BIRTH_DATE_MESSAGE = 'The birth date must be before today.'
export const REGULARIZATION_DATE_MESSAGE = 'The regularization date cannot be before the hire date.'
export const BANK_ACCOUNT_REQUIRED_MESSAGE = 'Bank account no. is required when paying by bank.'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const ACTIVE_STATUS = 'active'
const BANK_METHOD = 'bank'
const EDITABLE_STATUS_VALUES = Object.freeze(['active', 'on_leave'])

// the 23 keys of a create request, in contract order (plan-be Data)
export const CREATE_PAYLOAD_KEYS = Object.freeze([
  'last_name',
  'first_name',
  'middle_name',
  'suffix',
  'sex',
  'birth_date',
  'civil_status',
  'address',
  'contact',
  'personal_email',
  'emergency_contact_name',
  'emergency_contact_relationship',
  'emergency_contact_number',
  'department_id',
  'position_id',
  'employment_type',
  'hire_date',
  'regularization_date',
  'is_substituted_filing',
  'is_minimum_wage_earner',
  'pay_basis',
  'payment_method',
  'bank_name',
])

function isRecordObject(record) {
  return record !== null && typeof record === 'object'
}

function toText(fieldValue) {
  if (fieldValue === null || fieldValue === undefined) return ''
  return String(fieldValue).trim()
}

function toTextOrNull(fieldValue) {
  const fieldText = toText(fieldValue)
  return fieldText === '' ? null : fieldText
}

function toTextValue(fieldValue) {
  return fieldValue ?? ''
}

function hasOption(options, optionValue) {
  return options.some((option) => option.value === optionValue)
}

function buildSensitiveBlankForm() {
  return Object.fromEntries(SENSITIVE_FIELDS.map((sensitiveField) => [sensitiveField.key, '']))
}

export function createEmptyHrEmployeeForm() {
  return {
    last_name: '',
    first_name: '',
    middle_name: '',
    suffix: '',
    sex: '',
    birth_date: '',
    civil_status: '',
    address: '',
    contact: '',
    personal_email: '',
    emergency_contact_name: '',
    emergency_contact_relationship: '',
    emergency_contact_number: '',
    department_id: '',
    position_id: '',
    employment_type: '',
    employment_status: ACTIVE_STATUS,
    hire_date: '',
    regularization_date: '',
    is_substituted_filing: false,
    is_minimum_wage_earner: false,
    pay_basis: '',
    payment_method: '',
    bank_name: '',
    ...buildSensitiveBlankForm(),
    has_stored_bank_account: false,
  }
}

function buildPersonalFormPart(employee) {
  return {
    last_name: toTextValue(employee.last_name),
    first_name: toTextValue(employee.first_name),
    middle_name: toTextValue(employee.middle_name),
    suffix: toTextValue(employee.suffix),
    sex: toTextValue(employee.sex),
    birth_date: toTextValue(employee.birth_date),
    civil_status: toTextValue(employee.civil_status),
    address: toTextValue(employee.address),
    contact: toTextValue(employee.contact),
    personal_email: toTextValue(employee.personal_email),
    emergency_contact_name: toTextValue(employee.emergency_contact_name),
    emergency_contact_relationship: toTextValue(employee.emergency_contact_relationship),
    emergency_contact_number: toTextValue(employee.emergency_contact_number),
  }
}

function buildEmploymentFormPart(employee) {
  return {
    department_id: toIdText(employee.department?.id),
    position_id: toIdText(employee.position?.id),
    employment_type: toTextValue(employee.employment_type),
    employment_status: employee.employment_status ?? ACTIVE_STATUS,
    hire_date: toTextValue(employee.hire_date),
    regularization_date: toTextValue(employee.regularization_date),
  }
}

function buildPayFormPart(employee) {
  return {
    is_substituted_filing: employee.is_substituted_filing === true,
    is_minimum_wage_earner: employee.is_minimum_wage_earner === true,
    pay_basis: toTextValue(employee.pay_basis),
    payment_method: toTextValue(employee.payment_method),
    bank_name: toTextValue(employee.bank_name),
  }
}

export function buildFormFromHrEmployee(employee) {
  if (!isRecordObject(employee)) return createEmptyHrEmployeeForm()
  return {
    ...buildPersonalFormPart(employee),
    ...buildEmploymentFormPart(employee),
    ...buildPayFormPart(employee),
    ...buildSensitiveBlankForm(),
    has_stored_bank_account: employee.bank_account_no !== null && employee.bank_account_no !== undefined,
  }
}

function findLengthError(fieldText, maxLength) {
  return fieldText.length > maxLength ? [`Must be ${maxLength} characters or fewer.`] : null
}

function findRequiredNameErrors(formValues) {
  const nameErrors = {}
  for (const nameKey of ['last_name', 'first_name']) {
    const nameText = toText(formValues[nameKey])
    if (nameText === '') nameErrors[nameKey] = [REQUIRED_MESSAGE]
    else if (nameText.length > NAME_MAX_LENGTH) nameErrors[nameKey] = findLengthError(nameText, NAME_MAX_LENGTH)
  }
  return nameErrors
}

const TEXT_LIMITS = Object.freeze({
  middle_name: NAME_MAX_LENGTH,
  suffix: SUFFIX_MAX_LENGTH,
  address: ADDRESS_MAX_LENGTH,
  contact: CONTACT_MAX_LENGTH,
  emergency_contact_name: EMERGENCY_NAME_MAX_LENGTH,
  emergency_contact_relationship: EMERGENCY_RELATIONSHIP_MAX_LENGTH,
  emergency_contact_number: EMERGENCY_NUMBER_MAX_LENGTH,
  bank_name: BANK_NAME_MAX_LENGTH,
})

function findTextLimitErrors(formValues) {
  const limitErrors = {}
  for (const [fieldKey, maxLength] of Object.entries(TEXT_LIMITS)) {
    const lengthError = findLengthError(toText(formValues[fieldKey]), maxLength)
    if (lengthError !== null) limitErrors[fieldKey] = lengthError
  }
  return limitErrors
}

function findEmailErrors(formValues) {
  const emailText = toText(formValues.personal_email)
  if (emailText === '') return {}
  if (emailText.length > PERSONAL_EMAIL_MAX_LENGTH) {
    return { personal_email: findLengthError(emailText, PERSONAL_EMAIL_MAX_LENGTH) }
  }
  return EMAIL_PATTERN.test(emailText) ? {} : { personal_email: [EMAIL_MESSAGE] }
}

function findPersonalErrors(formValues, todayIso) {
  const personalErrors = {
    ...findRequiredNameErrors(formValues),
    ...findTextLimitErrors(formValues),
    ...findEmailErrors(formValues),
  }
  if (!hasOption(SEX_OPTIONS, formValues.sex)) personalErrors.sex = [CHOOSE_MESSAGE]
  const birthDate = toText(formValues.birth_date)
  if (birthDate !== '' && birthDate >= todayIso) personalErrors.birth_date = [BIRTH_DATE_MESSAGE]
  const civilStatus = toText(formValues.civil_status)
  if (civilStatus !== '' && !hasOption(CIVIL_STATUS_OPTIONS, civilStatus)) personalErrors.civil_status = [CHOOSE_MESSAGE]
  return personalErrors
}

function findEmploymentErrors(formValues) {
  const employmentErrors = {}
  const hireDate = toText(formValues.hire_date)
  const regularizationDate = toText(formValues.regularization_date)
  if (!hasOption(EMPLOYMENT_TYPE_OPTIONS, formValues.employment_type)) employmentErrors.employment_type = [CHOOSE_MESSAGE]
  if (!EDITABLE_STATUS_VALUES.includes(formValues.employment_status)) employmentErrors.employment_status = [CHOOSE_MESSAGE]
  if (hireDate === '') employmentErrors.hire_date = [REQUIRED_MESSAGE]
  if (hireDate !== '' && regularizationDate !== '' && regularizationDate < hireDate) {
    employmentErrors.regularization_date = [REGULARIZATION_DATE_MESSAGE]
  }
  return employmentErrors
}

function findSensitiveErrors(formValues) {
  const sensitiveErrors = {}
  for (const sensitiveField of SENSITIVE_FIELDS) {
    const fieldError = findSensitiveFieldError(sensitiveField.key, formValues[sensitiveField.key])
    if (fieldError !== '') sensitiveErrors[sensitiveField.key] = [fieldError]
  }
  return sensitiveErrors
}

function isBankAccountMissing(formValues) {
  const isBankPayment = formValues.payment_method === BANK_METHOD
  const hasTypedAccount = toText(formValues[BANK_ACCOUNT_KEY]) !== ''
  return isBankPayment && formValues.has_stored_bank_account === false && !hasTypedAccount
}

function findPayErrors(formValues) {
  const payErrors = { ...findSensitiveErrors(formValues) }
  const payBasis = toText(formValues.pay_basis)
  const paymentMethod = toText(formValues.payment_method)
  if (payBasis !== '' && !hasOption(PAY_BASIS_OPTIONS, payBasis)) payErrors.pay_basis = [CHOOSE_MESSAGE]
  if (paymentMethod !== '' && !hasOption(PAYMENT_METHOD_OPTIONS, paymentMethod)) payErrors.payment_method = [CHOOSE_MESSAGE]
  if (isBankAccountMissing(formValues)) payErrors[BANK_ACCOUNT_KEY] = [BANK_ACCOUNT_REQUIRED_MESSAGE]
  return payErrors
}

export function findHrEmployeePayErrors(formValues) {
  return findPayErrors(formValues)
}

export function findHrEmployeeFormErrors(formValues, todayIso) {
  return {
    ...findPersonalErrors(formValues, todayIso),
    ...findEmploymentErrors(formValues),
    ...findPayErrors(formValues),
  }
}

function buildPersonalPayload(formValues) {
  return {
    last_name: toText(formValues.last_name),
    first_name: toText(formValues.first_name),
    middle_name: toTextOrNull(formValues.middle_name),
    suffix: toTextOrNull(formValues.suffix),
    sex: formValues.sex,
    birth_date: toTextOrNull(formValues.birth_date),
    civil_status: toTextOrNull(formValues.civil_status),
    address: toTextOrNull(formValues.address),
    contact: toTextOrNull(formValues.contact),
    personal_email: toTextOrNull(formValues.personal_email),
    emergency_contact_name: toTextOrNull(formValues.emergency_contact_name),
    emergency_contact_relationship: toTextOrNull(formValues.emergency_contact_relationship),
    emergency_contact_number: toTextOrNull(formValues.emergency_contact_number),
  }
}

function buildEmploymentPayload(formValues) {
  return {
    department_id: toRecordId(formValues.department_id),
    position_id: toRecordId(formValues.position_id),
    employment_type: formValues.employment_type,
    hire_date: toText(formValues.hire_date),
    regularization_date: toTextOrNull(formValues.regularization_date),
  }
}

function buildPayPayload(formValues) {
  return {
    is_substituted_filing: formValues.is_substituted_filing === true,
    is_minimum_wage_earner: formValues.is_minimum_wage_earner === true,
    pay_basis: toTextOrNull(formValues.pay_basis),
    payment_method: toTextOrNull(formValues.payment_method),
    bank_name: toTextOrNull(formValues.bank_name),
  }
}

export function buildHrEmployeePayPayload(formValues) {
  const payPayload = buildPayPayload(formValues)
  const typedBankAccount = toText(formValues[BANK_ACCOUNT_KEY])
  if (typedBankAccount === '') return payPayload
  return { ...payPayload, [BANK_ACCOUNT_KEY]: stripIdSeparators(typedBankAccount) }
}

export function buildHrEmployeePayload(formValues, isCreating) {
  const employeePayload = {
    ...buildPersonalPayload(formValues),
    ...buildEmploymentPayload(formValues),
    ...buildPayPayload(formValues),
  }
  // the backend sets the status to active on create
  if (isCreating === false) employeePayload.employment_status = formValues.employment_status
  return { ...employeePayload, ...buildSensitivePayload(formValues) }
}
