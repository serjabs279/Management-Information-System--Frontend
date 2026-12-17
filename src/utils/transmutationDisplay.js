export const TRANSMUTATION_PRIOR_2026 = 'prior_2026'
export const TRANSMUTATION_MATATAG_2026 = 'matatag_2026'
export const TRANSMUTATION_NONE = 'none'

export const TRANSMUTATION_OPTIONS = Object.freeze(
  [
    {
      value: TRANSMUTATION_PRIOR_2026,
      label: 'Before SY 2026-2027',
      description: 'The DepEd Order 8, s. 2015 transmutation table.',
    },
    {
      value: TRANSMUTATION_MATATAG_2026,
      label: 'SY 2026-2027 transmutation',
      description: 'The adjusted DepEd transmutation table for this school year.',
    },
    {
      value: TRANSMUTATION_NONE,
      label: 'No transmutation',
      description: 'The initial grade, rounded to a whole number.',
    },
  ].map((option) => Object.freeze(option)),
)

export function findTransmutationOption(policy) {
  return TRANSMUTATION_OPTIONS.find((option) => option.value === policy) ?? TRANSMUTATION_OPTIONS[0]
}
