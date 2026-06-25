import { useState } from 'react'
import { useApp } from '../store'
import { generateListening, speak } from '../lib/api'
import { LISTEN_XP } from '../lib/stages'
import { PapelPicado } from '../components/PapelPicado'
import type { ListeningPassage } from '../types'

const TOPICS = [
  { label: 'Daily life', emoji: '☀️', topic: 'an ordinary day in someone’s life' },
  { label: 'Food', emoji: '🌮', topic: 'Mexican food and a favorite dish' },
  { label: 'A short story', emoji: '📖', topic: 'a short slice-of-life story with a small surprise at the end' },
  { label: 'Travel', emoji: '✈️', topic: 'a trip or a place worth visiting in Mexico' },
  { label: 'Mexico City', emoji: '🏙️', topic: 'life, people, and places in Mexico City' },
  { label: 'Culture', emoji: '🎶', topic: 'Mexican music, fiestas, or traditions' },
]
const SURPRISE = [
  'a funny thing that happened on the bus',
  'a grandmother’s recipe and a Sunday meal',
  'a beloved neighborhood taquería',
  'a rainy afternoon and a warm drink',
  'a weekend with family',
  'getting a little lost in a new city',
  'a street dog that adopted the neighborhood',
]

// Real comprehensible-input creators from the research (search links never 404).
const CREATORS = [
  { name: 'Dreaming Spanish', note: 'Graded CI video — the gold standard', q: 'Dreaming Spanish' },
  { name: 'Spanish After Hours', note: 'Mexican CI, everyday topics', q: 'Spanish After Hours Mexico' },
  { name: 'No Hay Tos', note: 'Colloquial Mexican Spanish podcast', q: 'No Hay Tos podcast' },
  { name: 'Butterfly Spanish', note: 'Friendly lessons & culture', q: 'Butterfly Spanish' },
]

type View = 'pick' | 'loading' | 'play'

export function Listen() {
  const level = useApp((s) => s.profile?.level ?? 'A1')
  const goal = useApp((s) => s.profile?.goal ?? undefined)
  const awardXp = useApp((s) => s.awardXp)

  const [view, setView] = useState<View>('pick')
  const [passage, setPassage] = useState<ListeningPassage | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function generate(topic: string) {
    setError(null)
    setView('loading')
    try {
      const p = await generateListening(level, topic, goal)
      setPassage(p)
      setView('play')
      speak(p.text).catch(() => {}) // listen-first: audio starts right away
    } catch (e) {
      setError(friendly(e))
      setView('pick')
    }
  }

  if (view === 'loading') {
    return (
      <div className="grid min-h-dvh place-items-center px-8 text-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-[3px] border-sand border-t-terracotta" />
          <p className="text-sm text-clay">Writing something just for your level…</p>
        </div>
      </div>
    )
  }

  if (view === 'play' && passage) {
    return <Player passage={passage} onDone={(xp) => { if (xp) awardXp(LISTEN_XP); setView('pick'); setPassage(null) }} />
  }

  return (
    <div className="px-5 pb-6 pt-3">
      <PapelPicado className="-mx-5 mb-5" />
      <h1 className="font-display text-3xl font-semibold text-ink">Listen</h1>
      <p className="mb-5 text-sm text-clay">
        Short stories at <span className="font-semibold text-ink">just above your level</span> ({level}). Listen first,
        get the gist, then peek at the words. This is how your ear gets fast.
      </p>

      {error && <p className="mb-3 text-sm text-terracotta-dark">{error}</p>}

      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-clay">Pick a topic</h2>
      <div className="grid grid-cols-2 gap-2">
        {TOPICS.map((t) => (
          <button
            key={t.label}
            onClick={() => generate(t.topic)}
            className="flex items-center gap-2 rounded-2xl border border-sand bg-white px-4 py-4 text-left font-medium text-ink shadow-sm transition active:scale-[0.99] hover:-translate-y-0.5 hover:shadow-md"
          >
            <span className="text-xl">{t.emoji}</span>
            {t.label}
          </button>
        ))}
      </div>

      <button
        onClick={() => generate(SURPRISE[Math.floor(Math.random() * SURPRISE.length)])}
        className="mt-3 w-full rounded-2xl bg-terracotta py-4 text-center font-semibold text-white shadow-sm active:scale-[0.99]"
      >
        🎲 Surprise me
      </button>

      <h2 className="mb-3 mt-8 text-sm font-semibold uppercase tracking-wide text-clay">Keep listening (real creators)</h2>
      <div className="space-y-2">
        {CREATORS.map((c) => (
          <a
            key={c.name}
            href={`https://www.youtube.com/results?search_query=${encodeURIComponent(c.q)}`}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-between rounded-2xl border border-sand bg-white px-4 py-3 shadow-sm active:scale-[0.99]"
          >
            <div>
              <p className="font-semibold text-ink">{c.name}</p>
              <p className="text-xs text-clay">{c.note}</p>
            </div>
            <span className="text-clay">↗</span>
          </a>
        ))}
      </div>
    </div>
  )
}

function Player({ passage, onDone }: { passage: ListeningPassage; onDone: (awardXp: boolean) => void }) {
  const [playing, setPlaying] = useState(false)
  const [showText, setShowText] = useState(false)
  const [showEn, setShowEn] = useState(false)
  const [answers, setAnswers] = useState<Record<number, number>>({})

  async function play() {
    setPlaying(true)
    try {
      await speak(passage.text)
    } finally {
      setPlaying(false)
    }
  }

  return (
    <div className="px-5 pb-28 pt-6">
      <button onClick={() => onDone(false)} className="mb-4 text-sm font-medium text-clay">← Listen</button>

      <p className="text-sm font-semibold uppercase tracking-wide text-terracotta">{passage.title_en}</p>
      <h1 className="mb-4 font-display text-3xl font-semibold text-ink">{passage.title}</h1>

      <div className="mb-5 flex flex-col items-center gap-2 rounded-3xl border border-sand bg-white p-6 shadow-sm">
        <button
          onClick={play}
          className="grid h-20 w-20 place-items-center rounded-full bg-terracotta text-white shadow-lg active:scale-95"
          aria-label="Play"
        >
          {playing ? (
            <span className="h-6 w-6 animate-spin rounded-full border-2 border-white/40 border-t-white" />
          ) : (
            <svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
          )}
        </button>
        <p className="text-xs text-clay">{playing ? 'Playing…' : 'Tap to listen again'}</p>
      </div>

      {!showText ? (
        <button
          onClick={() => setShowText(true)}
          className="mb-6 w-full rounded-2xl bg-night/5 py-3 text-center text-sm font-semibold text-night"
        >
          🙈 Listen first · show transcript
        </button>
      ) : (
        <div className="mb-6 rounded-2xl border border-sand bg-white p-4 shadow-sm">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-clay">Transcript</span>
            <button
              onClick={() => setShowEn((v) => !v)}
              className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${showEn ? 'bg-night text-white' : 'bg-cream text-clay'}`}
            >
              EN
            </button>
          </div>
          <p className="whitespace-pre-line text-[15px] leading-relaxed text-ink">{passage.text}</p>
          {showEn && <p className="mt-3 whitespace-pre-line border-t border-sand pt-3 text-sm italic leading-relaxed text-clay">{passage.text_en}</p>}
        </div>
      )}

      {passage.glossary.length > 0 && (
        <div className="mb-6">
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-clay">Words to catch</h2>
          <div className="flex flex-wrap gap-2">
            {passage.glossary.map((g, i) => (
              <button
                key={i}
                onClick={() => speak(g.term).catch(() => {})}
                className="rounded-full border border-sand bg-white px-3 py-1.5 text-sm shadow-sm active:scale-95"
              >
                <span className="font-semibold text-terracotta-dark">{g.term}</span>
                <span className="text-clay"> · {g.en}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {passage.questions.length > 0 && (
        <div className="mb-6">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-clay">Did you get the gist?</h2>
          <div className="space-y-4">
            {passage.questions.map((q, qi) => (
              <div key={qi}>
                <p className="mb-2 text-sm font-medium text-ink">{q.q}</p>
                <div className="space-y-1.5">
                  {q.choices.map((c, ci) => {
                    const picked = answers[qi]
                    const isPicked = picked === ci
                    const reveal = picked !== undefined
                    const correct = ci === q.answer
                    let cls = 'border-sand bg-white text-ink'
                    if (reveal && correct) cls = 'border-agave bg-agave/10 text-agave'
                    else if (reveal && isPicked && !correct) cls = 'border-rosa bg-rosa/10 text-rosa'
                    return (
                      <button
                        key={ci}
                        disabled={reveal}
                        onClick={() => setAnswers((a) => ({ ...a, [qi]: ci }))}
                        className={`flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-left text-sm transition ${cls}`}
                      >
                        {c}
                        {reveal && correct && <span>✓</span>}
                        {reveal && isPicked && !correct && <span>✗</span>}
                      </button>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="fixed inset-x-0 bottom-0 mx-auto max-w-md border-t border-sand bg-cream/95 p-4 pb-[calc(env(safe-area-inset-bottom)+1rem)] backdrop-blur">
        <button
          onClick={() => onDone(true)}
          className="w-full rounded-2xl bg-terracotta py-4 text-center font-semibold text-white shadow-sm active:scale-[0.99]"
        >
          Done · +{LISTEN_XP} XP
        </button>
      </div>
    </div>
  )
}

function friendly(e: unknown) {
  const m = String(e instanceof Error ? e.message : e)
  if (m.includes('ANTHROPIC')) return "The writer (Claude) isn't set up on the server yet."
  return "Couldn't write a passage right now — try again."
}
