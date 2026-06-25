import {
  fsrs,
  generatorParameters,
  createEmptyCard,
  Rating,
  State,
  type Card,
  type Grade,
} from 'ts-fsrs'
import type { SrsState } from '../types'

// 90% target retrievability (the doc's recommended default).
const scheduler = fsrs(generatorParameters({ request_retention: 0.9, enable_fuzz: true }))

export { Rating }
export type { Grade }

/** Human labels for the four review buttons. */
export const RATING_LABELS: { rating: Grade; label: string; tone: string }[] = [
  { rating: Rating.Again, label: 'Again', tone: 'bg-rosa' },
  { rating: Rating.Hard, label: 'Hard', tone: 'bg-clay' },
  { rating: Rating.Good, label: 'Good', tone: 'bg-agave' },
  { rating: Rating.Easy, label: 'Easy', tone: 'bg-marigold' },
]

/** Build a fresh ts-fsrs card (for a chunk the user has never seen). */
export function emptyCard(): Card {
  return createEmptyCard()
}

/** DB row -> ts-fsrs Card. */
export function rowToCard(row: Partial<SrsState> & Record<string, unknown>): Card {
  const base = createEmptyCard()
  return {
    ...base,
    due: row.due_at ? new Date(row.due_at as string) : base.due,
    stability: (row.stability as number) ?? base.stability,
    difficulty: (row.difficulty as number) ?? base.difficulty,
    elapsed_days: (row.elapsed_days as number) ?? 0,
    scheduled_days: (row.scheduled_days as number) ?? 0,
    learning_steps: (row.learning_steps as number) ?? 0,
    reps: (row.reps as number) ?? 0,
    lapses: (row.lapses as number) ?? 0,
    state: ((row.state as number) ?? State.New) as State,
    last_review: row.last_review ? new Date(row.last_review as string) : undefined,
  }
}

/** ts-fsrs Card -> DB columns (for upsert into srs_state). */
export function cardToRow(card: Card) {
  return {
    difficulty: card.difficulty,
    stability: card.stability,
    elapsed_days: card.elapsed_days,
    scheduled_days: card.scheduled_days,
    learning_steps: card.learning_steps ?? 0,
    reps: card.reps,
    lapses: card.lapses,
    state: card.state,
    last_review: card.last_review ? card.last_review.toISOString() : null,
    due_at: card.due.toISOString(),
  }
}

/** Apply a review rating and return the next card state. */
export function review(card: Card, rating: Grade, now = new Date()): Card {
  return scheduler.next(card, now, rating).card
}

/** Retrievability right now, 0..1 (for progress display). */
export function retrievabilityNow(card: Card, now = new Date()): number {
  return scheduler.get_retrievability(card, now, false) as number
}
