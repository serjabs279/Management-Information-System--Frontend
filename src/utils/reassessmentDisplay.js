export const REASSESSMENT_POLICY_HIGHEST = 'highest'
export const REASSESSMENT_POLICY_REPLACEMENT = 'replacement'
export const REASSESSMENT_POLICY_AVERAGE = 'average'

export const REASSESSMENT_OPTIONS = Object.freeze(
  [
    { value: REASSESSMENT_POLICY_HIGHEST, label: 'Highest of both scores' },
    { value: REASSESSMENT_POLICY_REPLACEMENT, label: 'Reassessment score replaces the original' },
    { value: REASSESSMENT_POLICY_AVERAGE, label: 'Average of both scores' },
  ].map((option) => Object.freeze(option)),
)

export const REASSESSMENT_DEFAULTS = Object.freeze({
  is_enabled: false,
  policy: REASSESSMENT_POLICY_HIGHEST,
  mastery_threshold: 75,
  intervention_threshold: 50,
})

export const REASSESSMENT_STATUS_LABELS = Object.freeze({
  normal: 'Normal',
  mastered: 'Mastered',
  eligible: 'Eligible',
  reassessed: 'Reassessed',
})

const PERCENT_SCALE = 100
const AVERAGE_DIVISOR = 2
const AVERAGE_SCALE = 100

export function findReassessmentOption(policy) {
  return REASSESSMENT_OPTIONS.find((option) => option.value === policy) ?? REASSESSMENT_OPTIONS[0]
}

export function buildReassessmentSettings(serverBlock) {
  if (serverBlock === null || typeof serverBlock !== 'object') return { ...REASSESSMENT_DEFAULTS }
  return {
    is_enabled: Boolean(serverBlock.is_enabled),
    policy: findReassessmentOption(serverBlock.policy).value,
    mastery_threshold: Number(serverBlock.mastery_threshold ?? REASSESSMENT_DEFAULTS.mastery_threshold),
    intervention_threshold: Number(serverBlock.intervention_threshold ?? REASSESSMENT_DEFAULTS.intervention_threshold),
  }
}

export function isMasteredScore(scoreText, highestScore, masteryThreshold) {
  const scoreValue = Number(scoreText)
  if (scoreText === '' || scoreText === null || scoreText === undefined) return false
  if (!Number.isFinite(scoreValue) || highestScore <= 0) return false
  return scoreValue * PERCENT_SCALE >= highestScore * masteryThreshold
}

export function resolveEffectiveScore(originalText, reassessmentText, policy) {
  const originalValue = Number(originalText)
  const reassessmentValue = Number(reassessmentText)
  if (!Number.isFinite(originalValue)) return ''
  if (reassessmentText === '' || reassessmentText === null || reassessmentText === undefined) return originalText
  if (!Number.isFinite(reassessmentValue)) return originalText
  if (policy === REASSESSMENT_POLICY_REPLACEMENT) return reassessmentText
  if (policy === REASSESSMENT_POLICY_AVERAGE) {
    const meanValue = Math.round((((originalValue + reassessmentValue) / AVERAGE_DIVISOR) * AVERAGE_SCALE)) / AVERAGE_SCALE
    return String(meanValue)
  }
  return reassessmentValue > originalValue ? reassessmentText : originalText
}

export function buildCellStatus(originalText, reassessmentText, activity, settings) {
  if (originalText === '' || originalText === null || originalText === undefined) return 'normal'
  if (!settings.is_enabled || !activity.allows_reassessment) return 'normal'
  if (isMasteredScore(originalText, activity.highest_possible_score, settings.mastery_threshold)) return 'mastered'
  if (reassessmentText === '' || reassessmentText === null || reassessmentText === undefined) return 'eligible'
  return 'reassessed'
}
