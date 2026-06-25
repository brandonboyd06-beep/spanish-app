export type Register = 'formal' | 'neutral' | 'casual' | 'vulgar'
export type Region = 'mx-central' | 'mx-north' | 'mx-south' | 'pan'

export interface Chunk {
  id: string
  text: string
  gloss_en: string
  literal_en: string | null
  audio_url: string | null
  ipa: string | null
  register: Register
  region: Region
  frequency_rank: number | null
  tags: string[]
  notes: string | null
}

export interface Persona {
  name: string
  role: string
  voice_id?: string
  personality?: string
}

export interface KeyWord {
  es: string
  en: string
}

export interface Scenario {
  id: string
  slug: string
  title: string
  title_en: string
  description: string
  function: string
  level: string
  sequence: number
  persona: Persona
  target_chunk_ids: string[]
  key_words: KeyWord[]
  opening_line: string | null
  opening_line_en: string | null
  success_criteria: string | null
}

export interface UserProfile {
  id: string
  display_name: string | null
  level: string
  goal: string | null
  motivation: string | null
  streak_count: number
  xp: number
  last_active_date: string | null
  settings: Record<string, unknown>
}

export interface SrsState {
  user_id: string
  chunk_id: string
  difficulty: number
  stability: number
  retrievability: number | null
  reps: number
  lapses: number
  state: number
  last_review: string | null
  due_at: string
}

export interface Progress {
  id: string
  user_id: string
  scenario_id: string | null
  status: 'not_started' | 'in_progress' | 'completed'
  mastery: number
  chunks_used_spontaneously: number
  completed_stages: string[]
  completed_at: string | null
}

// ---- Claude grading object (matches the JSON schema enforced server-side) ----
export interface GradeError {
  original: string
  correction: string
  type: 'grammar' | 'vocab' | 'register' | 'pronunciation' | 'other'
  note_en: string
}

export interface Grade {
  comprehensible: boolean
  register_fit: 'too_formal' | 'good' | 'too_casual'
  errors: GradeError[]
  recast: string // the natural Mexican way to say what they meant
  chunks_used: string[] // ids or texts of target chunks they used
  score: number // 0-100 communicative success
  encouragement_en: string
}

export interface DecodeNote {
  term: string
  plain: string
}

export interface ChatTurn {
  role: 'user' | 'assistant'
  content: string
  translation?: string // English gloss (for assistant turns, shown via EN toggle)
  register?: Register
  decoded?: string // native mode: the line in clean, fully-spelled Spanish
  notes?: DecodeNote[] // native mode: slang/reductions glossed
  audio_url?: string | null
  grade?: Grade | null
}

export interface ListenQuestion {
  q: string
  choices: string[]
  answer: number
}

export interface GlossItem {
  term: string
  en: string
}

export interface ListeningPassage {
  title: string
  title_en: string
  text: string
  text_en: string
  glossary: GlossItem[]
  questions: ListenQuestion[]
}

export interface PlacementAssess {
  spoken: string
  spoken_en: string
  hint_en: string
  done: boolean
  level: 'A0' | 'A1' | 'A2' | 'B1' | 'B2' | 'C1'
  confidence: number
  summary_en: string
}
