import { supabase, callFn } from './supabase'
import { playBase64 } from './audio'
import type {
  Chunk,
  Scenario,
  UserProfile,
  Grade,
  Progress,
  PlacementAssess,
  Register,
  DecodeNote,
  ListeningPassage,
} from '../types'

// ---------------- Auth / profile ----------------

/** Load the signed-in user's profile, creating a row on first login. Requires a session. */
export async function ensureProfile(): Promise<UserProfile> {
  const { data: sess } = await supabase.auth.getSession()
  if (!sess.session) throw new Error('No session')
  const uid = sess.session.user.id

  // Upsert a profile row (RLS lets a user write only their own).
  const { data: existing } = await supabase
    .from('users')
    .select('*')
    .eq('id', uid)
    .maybeSingle()

  if (existing) return existing as UserProfile

  const { data: created, error } = await supabase
    .from('users')
    .insert({ id: uid })
    .select()
    .single()
  if (error) throw error
  return created as UserProfile
}

export async function updateProfile(patch: Partial<UserProfile>): Promise<UserProfile> {
  const { data: sess } = await supabase.auth.getSession()
  const uid = sess.session!.user.id
  const { data, error } = await supabase
    .from('users')
    .update(patch)
    .eq('id', uid)
    .select()
    .single()
  if (error) throw error
  return data as UserProfile
}

// ---------------- Content ----------------

export async function getScenarios(): Promise<Scenario[]> {
  const { data, error } = await supabase
    .from('scenarios')
    .select('*')
    .order('sequence')
  if (error) throw error
  return (data ?? []) as Scenario[]
}

export async function getScenario(slug: string): Promise<Scenario> {
  const { data, error } = await supabase
    .from('scenarios')
    .select('*')
    .eq('slug', slug)
    .single()
  if (error) throw error
  return data as Scenario
}

export async function getChunks(ids: string[]): Promise<Chunk[]> {
  if (!ids.length) return []
  const { data, error } = await supabase.from('chunks').select('*').in('id', ids)
  if (error) throw error
  // preserve requested order
  const map = new Map((data as Chunk[]).map((c) => [c.id, c]))
  return ids.map((id) => map.get(id)).filter(Boolean) as Chunk[]
}

export async function getProgress(): Promise<Progress[]> {
  const { data, error } = await supabase.from('progress').select('*')
  if (error) throw error
  return (data ?? []) as Progress[]
}

export async function markScenarioProgress(
  scenarioId: string,
  patch: Partial<Progress>,
): Promise<void> {
  const { data: sess } = await supabase.auth.getSession()
  const uid = sess.session!.user.id
  const { error } = await supabase
    .from('progress')
    .upsert(
      { user_id: uid, scenario_id: scenarioId, ...patch, updated_at: new Date().toISOString() },
      { onConflict: 'user_id,scenario_id' },
    )
  if (error) throw error
}

/** Mark one rung of a scenario complete. Returns whether it was newly completed
 *  (false if the learner had already cleared this rung before). */
export async function markStageDone(scenarioId: string, stageKey: string): Promise<{ newly: boolean }> {
  const { data: sess } = await supabase.auth.getSession()
  const uid = sess.session!.user.id
  const { data: existing } = await supabase
    .from('progress')
    .select('completed_stages, completed_at')
    .eq('user_id', uid)
    .eq('scenario_id', scenarioId)
    .maybeSingle()

  const prior = new Set<string>(existing?.completed_stages ?? [])
  const newly = !prior.has(stageKey)
  prior.add(stageKey)
  const completed_stages = [...prior]
  const isDone = prior.has('roleplay') || prior.has('native')

  const { error } = await supabase.from('progress').upsert(
    {
      user_id: uid,
      scenario_id: scenarioId,
      completed_stages,
      status: isDone ? 'completed' : 'in_progress',
      completed_at: isDone ? (existing?.completed_at ?? new Date().toISOString()) : null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,scenario_id' },
  )
  if (error) throw error
  return { newly }
}

export interface XpResult {
  xp: number
  streak_count: number
  streak_incremented: boolean
}

/** Award XP and advance the streak (atomic, server-side). */
export async function awardXp(amount: number, countsForStreak = true): Promise<XpResult | null> {
  if (amount <= 0) return null
  // Device-local date so the streak rolls over at the user's midnight.
  const today = new Date()
  const localDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
  const { data, error } = await supabase.rpc('award_xp', {
    p_amount: Math.round(amount),
    p_counts_for_streak: countsForStreak,
    p_today: localDate,
  })
  if (error) throw error
  const row = Array.isArray(data) ? data[0] : data
  return row as XpResult
}

// ---------------- Edge functions (Claude + ElevenLabs) ----------------

export interface ChatArgs {
  scenario: Pick<Scenario, 'title' | 'description' | 'persona' | 'success_criteria'>
  targetChunks: { text: string; gloss_en: string }[]
  level: string
  history: { role: 'user' | 'assistant'; content: string }[]
  userText: string
  native?: boolean // native-speed rung: faster, slangier, less scaffolding
}

export interface ChatReply {
  reply: string
  reply_en: string
  register: Register
  decoded: string
  notes: DecodeNote[]
}

export async function chat(args: ChatArgs): Promise<ChatReply> {
  const r = await callFn<ChatReply>('chat', args)
  return {
    reply: r.reply,
    reply_en: r.reply_en ?? '',
    register: r.register ?? 'neutral',
    decoded: r.decoded ?? '',
    notes: r.notes ?? [],
  }
}


export interface GradeArgs {
  scenario: Pick<Scenario, 'title' | 'description'>
  targetChunks: { text: string; gloss_en: string }[]
  level: string
  npcLine: string
  userText: string
}

export async function grade(args: GradeArgs): Promise<Grade> {
  const { grade } = await callFn<{ grade: Grade }>('grade', args)
  return grade
}

export async function transcribe(base64: string, mime: string): Promise<string> {
  const { text } = await callFn<{ text: string }>('stt', { audio: base64, mime })
  return text
}

export async function placement(
  history: { role: 'user' | 'assistant'; content: string }[],
  userText: string,
  goal?: string,
): Promise<PlacementAssess> {
  const { assess } = await callFn<{ assess: PlacementAssess }>('placement', { history, userText, goal })
  return assess
}

export async function generateListening(
  level: string,
  topic: string,
  goal?: string,
): Promise<ListeningPassage> {
  const { passage } = await callFn<{ passage: ListeningPassage }>('listen', { level, topic, goal })
  return passage
}

// ---- TTS with a tiny in-memory cache so repeated phrases are instant ----
const ttsCache = new Map<string, string>()

export async function speak(text: string, voiceId?: string): Promise<void> {
  const key = (voiceId ?? '') + '|' + text
  let audio = ttsCache.get(key)
  if (!audio) {
    const res = await callFn<{ audio: string }>('tts', { text, voiceId })
    audio = res.audio
    if (audio) ttsCache.set(key, audio)
  }
  if (audio) await playBase64(audio)
}
