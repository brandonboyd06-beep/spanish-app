// The rung ladder every scenario climbs: super-basic words → phrases → guided
// conversation → native speed. Crucially, the CEFR band of each rung is RELATIVE
// to the scenario's own level, so a B2 scene's "Conversation" rung is really B2,
// while an A1 scene's is A1. A learner drops in at the hardest rung they can handle.

export type StageKey = 'words' | 'phrases' | 'roleplay' | 'native'

export interface Stage {
  key: StageKey
  label: string
  blurb: string
  offset: number // band = scenario level + offset
  emoji: string
}

export const STAGES: Stage[] = [
  { key: 'words', label: 'Key words', blurb: 'Learn the essential words, one at a time.', offset: -2, emoji: '🔤' },
  { key: 'phrases', label: 'Phrases', blurb: 'Whole phrases you can actually say.', offset: -1, emoji: '💬' },
  { key: 'roleplay', label: 'Conversation', blurb: 'Talk it through with the tutor.', offset: 0, emoji: '🎙️' },
  { key: 'native', label: 'Native speed', blurb: 'The real thing — fast, with slang.', offset: 1, emoji: '🔥' },
]

// XP is weighted toward OUTPUT: the speaking rungs earn far more than the
// receptive ones, and re-doing a cleared rung earns only a small "practice" XP.
export const STAGE_XP: Record<StageKey, number> = {
  words: 10,
  phrases: 15,
  roleplay: 40,
  native: 60,
}
export const REPEAT_XP = 8
// Bonus per target chunk the learner used spontaneously in a conversation (capped).
export const CHUNK_XP = 5
export const CHUNK_XP_CAP = 25
export const REVIEW_XP = 2 // per flashcard reviewed
export const LISTEN_XP = 12 // finishing a comprehensible-input listening passage

const LEVELS = ['A0', 'A1', 'A2', 'B1', 'B2', 'C1']
const clamp = (n: number) => Math.max(0, Math.min(LEVELS.length - 1, n))
const lrank = (l: string) => {
  const i = LEVELS.indexOf(l)
  return i < 0 ? 1 : i
}

/** The CEFR band a rung targets, relative to the scenario's own level. */
export function bandForStage(scenarioLevel: string, stageIndex: number): string {
  return LEVELS[clamp(lrank(scenarioLevel) + STAGES[stageIndex].offset)]
}

/** Where a learner "drops in": the hardest rung whose band they can still handle. */
export function entryStageIndex(learnerLevel: string, scenarioLevel: string): number {
  const lr = lrank(learnerLevel)
  let entry = 0
  for (let i = 0; i < STAGES.length; i++) {
    if (clamp(lrank(scenarioLevel) + STAGES[i].offset) <= lr) entry = i
  }
  return entry
}

export type StageStatus = 'done' | 'start' | 'warmup' | 'stretch'

export function stageStatus(
  index: number,
  entry: number,
  done: boolean,
  firstUnfinished: number,
): StageStatus {
  if (done) return 'done'
  if (index === firstUnfinished) return 'start' // recommended next rung
  if (index < entry) return 'warmup' // below your level — optional
  return 'stretch' // above where you'd normally start
}

/** Recommended next rung: first unfinished rung at/after the entry point,
 *  falling back to the first unfinished rung overall. */
export function firstUnfinishedIndex(entry: number, completed: Set<StageKey>): number {
  for (let i = entry; i < STAGES.length; i++) if (!completed.has(STAGES[i].key)) return i
  for (let i = 0; i < STAGES.length; i++) if (!completed.has(STAGES[i].key)) return i
  return STAGES.length
}
