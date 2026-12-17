export const SCORE_HISTORY_LIMIT = 50

export function createScoreHistory(presentDraft) {
  return { past: [], present: presentDraft, future: [] }
}

export function recordScoreHistory(history, nextDraft) {
  const past = [...history.past, history.present].slice(-SCORE_HISTORY_LIMIT)
  return { past, present: nextDraft, future: [] }
}

export function undoScoreHistory(history) {
  if (history.past.length === 0) return history
  return {
    past: history.past.slice(0, -1),
    present: history.past[history.past.length - 1],
    future: [history.present, ...history.future],
  }
}

export function redoScoreHistory(history) {
  if (history.future.length === 0) return history
  const [nextPresent, ...remainingFuture] = history.future
  return { past: [...history.past, history.present], present: nextPresent, future: remainingFuture }
}
