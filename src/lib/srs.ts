import { supabase } from './supabase'
import { rowToCard, cardToRow, review, type Grade } from './fsrs'
import type { Chunk } from '../types'

async function uid(): Promise<string> {
  const { data } = await supabase.auth.getSession()
  return data.session!.user.id
}

export interface DueItem {
  chunk: Chunk
  row: Record<string, unknown> | null
}

/** Chunks that are due for review right now, with their SRS rows. */
export async function getDueChunks(limit = 20): Promise<DueItem[]> {
  const { data, error } = await supabase
    .from('srs_state')
    .select('*, chunk:chunks(*)')
    .lte('due_at', new Date().toISOString())
    .order('due_at')
    .limit(limit)
  if (error) throw error
  return (data ?? [])
    .filter((r: Record<string, unknown>) => r.chunk)
    .map((r: Record<string, unknown>) => ({ chunk: r.chunk as Chunk, row: r }))
}

/** Count of due reviews (for the home badge). */
export async function getDueCount(): Promise<number> {
  const { count, error } = await supabase
    .from('srs_state')
    .select('*', { count: 'exact', head: true })
    .lte('due_at', new Date().toISOString())
  if (error) throw error
  return count ?? 0
}

/** Ensure SRS rows exist (state New, due now) for a set of chunks. */
export async function seedChunks(chunkIds: string[]): Promise<void> {
  if (!chunkIds.length) return
  const user_id = await uid()
  const rows = chunkIds.map((chunk_id) => ({
    user_id,
    chunk_id,
    due_at: new Date().toISOString(),
  }))
  // ignoreDuplicates so we never reset progress on already-seen chunks.
  const { error } = await supabase
    .from('srs_state')
    .upsert(rows, { onConflict: 'user_id,chunk_id', ignoreDuplicates: true })
  if (error) throw error
}

/** Apply a review rating to a chunk and persist the next schedule. */
export async function submitReview(
  chunkId: string,
  rating: Grade,
  existingRow: Record<string, unknown> | null,
): Promise<void> {
  const user_id = await uid()
  const card = rowToCard(existingRow ?? {})
  const next = review(card, rating)
  const { error } = await supabase
    .from('srs_state')
    .upsert(
      { user_id, chunk_id: chunkId, ...cardToRow(next) },
      { onConflict: 'user_id,chunk_id' },
    )
  if (error) throw error
}
