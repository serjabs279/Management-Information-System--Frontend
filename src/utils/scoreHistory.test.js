import { describe, it, expect } from 'vitest'
import {
  createScoreHistory,
  recordScoreHistory,
  redoScoreHistory,
  SCORE_HISTORY_LIMIT,
  undoScoreHistory,
} from '@/utils/scoreHistory.js'

const FIRST_DRAFT = { '1:1': '10' }
const SECOND_DRAFT = { '1:1': '12' }

describe('score history', () => {
  it('(1) records a change and clears redo', () => {
    const undone = undoScoreHistory(recordScoreHistory(createScoreHistory(FIRST_DRAFT), SECOND_DRAFT))
    const history = recordScoreHistory(undone, { '1:1': '14' })
    expect(history.present).toEqual({ '1:1': '14' })
    expect(history.past).toHaveLength(1)
    expect(history.future).toEqual([])
  })

  it('(2) undo moves the draft back and redo moves it forward', () => {
    const start = recordScoreHistory(createScoreHistory(FIRST_DRAFT), SECOND_DRAFT)
    const undone = undoScoreHistory(start)
    expect(undone.present).toEqual(FIRST_DRAFT)
    expect(undone.future).toEqual([SECOND_DRAFT])
    expect(redoScoreHistory(undone)).toEqual(start)
  })

  it('(3) undo at the start and redo at the end return the same history', () => {
    const start = createScoreHistory(FIRST_DRAFT)
    expect(undoScoreHistory(start)).toBe(start)
    expect(redoScoreHistory(start)).toBe(start)
  })

  it('(4) keeps at most the limit of past drafts', () => {
    let history = createScoreHistory({})
    for (let step = 0; step < SCORE_HISTORY_LIMIT + 5; step += 1) history = recordScoreHistory(history, { step })
    expect(history.past).toHaveLength(SCORE_HISTORY_LIMIT)
    expect(history.present).toEqual({ step: SCORE_HISTORY_LIMIT + 4 })
  })
})
