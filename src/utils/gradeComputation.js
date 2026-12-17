import {
  TRANSMUTATION_MATATAG_2026,
  TRANSMUTATION_NONE,
  TRANSMUTATION_PRIOR_2026,
} from '@/utils/transmutationDisplay.js'

export const COMPONENTS = Object.freeze(['ww', 'pt', 'qa'])

const SCORE_PATTERN = /^\d+(\.\d)?$/
const TENTHS_PER_POINT = 10
const PERCENT_SCALE = 100
const PERCENTAGE_TENTHS_FACTOR = 1000
const TRANSMUTATION_FLOOR = 60

// [lowest initial grade in hundredths, card grade], highest first
const PRIOR_2026_TABLE = Object.freeze([
  [10000, 100], [9840, 99], [9680, 98], [9520, 97], [9360, 96], [9200, 95],
  [9040, 94], [8880, 93], [8720, 92], [8560, 91], [8400, 90], [8240, 89],
  [8080, 88], [7920, 87], [7760, 86], [7600, 85], [7440, 84], [7280, 83],
  [7120, 82], [6960, 81], [6800, 80], [6640, 79], [6480, 78], [6320, 77],
  [6160, 76], [6000, 75], [5600, 74], [5200, 73], [4800, 72], [4400, 71],
  [4000, 70], [3600, 69], [3200, 68], [2800, 67], [2400, 66], [2000, 65],
  [1600, 64], [1200, 63], [800, 62], [468, 61],
])

const MATATAG_2026_TABLE = Object.freeze([
  [9950, 100], [9832, 99], [9714, 98], [9596, 97], [9478, 96], [9360, 95],
  [9242, 94], [9124, 93], [9006, 92], [8888, 91], [8770, 90], [8652, 89],
  [8534, 88], [8416, 87], [8298, 86], [8180, 85], [8062, 84], [7944, 83],
  [7826, 82], [7708, 81], [7590, 80], [7472, 79], [7354, 78], [7236, 77],
  [7118, 76], [7000, 75], [6534, 74], [6067, 73], [5601, 72], [5134, 71],
  [4667, 70], [4201, 69], [3734, 68], [3268, 67], [2801, 66], [2335, 65],
  [1868, 64], [1401, 63], [935, 62], [468, 61],
])

export function toTenths(scoreText) {
  if (typeof scoreText !== 'string') return null
  const trimmedText = scoreText.trim()
  if (!SCORE_PATTERN.test(trimmedText)) return null
  const [wholeText, decimalText = '0'] = trimmedText.split('.')
  return Number(wholeText) * TENTHS_PER_POINT + Number(decimalText)
}

function divideHalfUp(numerator, denominator) {
  return Math.floor((2 * numerator + denominator) / (2 * denominator))
}

function sumOneComponent(componentActivities, scoreTextByActivityId) {
  let rawTenths = 0
  let highestTotal = 0
  for (const activity of componentActivities) {
    rawTenths += toTenths(scoreTextByActivityId?.[activity.id]) ?? 0
    highestTotal += activity.highest_possible_score
  }
  return { rawTenths, highestTotal }
}

export function sumComponentTotals(activities, scoreTextByActivityId) {
  const activityList = Array.isArray(activities) ? activities : []
  const componentTotals = {}
  for (const component of COMPONENTS) {
    const componentActivities = activityList.filter((activity) => activity.component === component)
    componentTotals[component] = sumOneComponent(componentActivities, scoreTextByActivityId)
  }
  return componentTotals
}

function matchTransmutationTable(initialHundredths, transmutationTable) {
  const tableRow = transmutationTable.find(([lowestInitialGrade]) => initialHundredths >= lowestInitialGrade)
  return tableRow ? tableRow[1] : TRANSMUTATION_FLOOR
}

export function transmuteInitialGrade(initialHundredths, policy = TRANSMUTATION_PRIOR_2026) {
  if (policy === TRANSMUTATION_NONE) return divideHalfUp(initialHundredths, PERCENT_SCALE)
  if (policy === TRANSMUTATION_MATATAG_2026) return matchTransmutationTable(initialHundredths, MATATAG_2026_TABLE)
  return matchTransmutationTable(initialHundredths, PRIOR_2026_TABLE)
}

function computePercentage(componentTotal) {
  if (componentTotal.highestTotal === 0) return 0
  return divideHalfUp(componentTotal.rawTenths * PERCENTAGE_TENTHS_FACTOR, componentTotal.highestTotal)
}

export function computeQuarterGrade(componentTotals, weights, policy = TRANSMUTATION_PRIOR_2026) {
  const quarterGrade = {}
  let initialHundredths = 0
  for (const component of COMPONENTS) {
    const percentage = computePercentage(componentTotals[component])
    const weighted = divideHalfUp(percentage * weights[component], PERCENT_SCALE)
    quarterGrade[`${component}_percentage`] = percentage
    quarterGrade[`${component}_weighted`] = weighted
    initialHundredths += weighted
  }
  quarterGrade.initial_grade = initialHundredths
  quarterGrade.quarterly_grade = transmuteInitialGrade(initialHundredths, policy)
  return quarterGrade
}

export function formatHundredths(hundredthsValue) {
  const wholePart = Math.floor(hundredthsValue / PERCENT_SCALE)
  const fractionPart = hundredthsValue - wholePart * PERCENT_SCALE
  return `${wholePart}.${String(fractionPart).padStart(2, '0')}`
}

export function listEmptyComponents(activities) {
  const activityList = Array.isArray(activities) ? activities : []
  return COMPONENTS.filter((component) => !activityList.some((activity) => activity.component === component))
}
