import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../store'
import { placement, speak, transcribe } from '../lib/api'
import { startRecording, type Recorder } from '../lib/audio'
import { Avatar } from '../components/Avatar'
import { Confetti } from '../components/Confetti'
import type { PlacementAssess } from '../types'

interface Turn {
  role: 'user' | 'assistant'
  content: string
  translation?: string
  hint?: string
}

const LEVEL_BLURB: Record<string, string> = {
  A0: 'Brand new beginner',
  A1: 'Beginner',
  A2: 'Elementary',
  B1: 'Intermediate',
  B2: 'Upper intermediate',
  C1: 'Advanced',
}

export function Placement() {
  const nav = useNavigate()
  const { profile, patchProfile } = useApp()
  const [turns, setTurns] = useState<Turn[]>([])
  const [busy, setBusy] = useState(false)
  const [text, setText] = useState('')
  const [recording, setRecording] = useState(false)
  const [result, setResult] = useState<PlacementAssess | null>(null)
  const [error, setError] = useState<string | null>(null)
  const recRef = useRef<Recorder | null>(null)
  const bottomRef = useRef<HTMLDivElement>(null)
  const started = useRef(false)

  // Kick off the placement chat once.
  useEffect(() => {
    if (started.current) return
    started.current = true
    ;(async () => {
      setBusy(true)
      try {
        const a = await placement([], '[START_PLACEMENT]', profile?.goal ?? undefined)
        setTurns([{ role: 'assistant', content: a.spoken, translation: a.spoken_en, hint: a.hint_en }])
        speak(a.spoken).catch(() => {})
      } catch (e) {
        setError(friendly(e))
      } finally {
        setBusy(false)
      }
    })()
  }, [profile?.goal])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [turns, result])

  async function send(userText: string) {
    const clean = userText.trim()
    if (!clean || busy) return
    setText('')
    setError(null)
    const history = turns.map((t) => ({ role: t.role, content: t.content }))
    setTurns((t) => [...t, { role: 'user', content: clean }])
    setBusy(true)
    try {
      const a = await placement(history, clean, profile?.goal ?? undefined)
      setTurns((t) => [...t, { role: 'assistant', content: a.spoken, translation: a.spoken_en, hint: a.hint_en }])
      speak(a.spoken).catch(() => {})
      if (a.done) setResult(a)
    } catch (e) {
      setError(friendly(e))
    } finally {
      setBusy(false)
    }
  }

  async function toggleMic() {
    if (busy) return
    if (recording) {
      const rec = recRef.current
      recRef.current = null
      setRecording(false)
      if (!rec) return
      setBusy(true)
      try {
        const { base64, mime } = await rec.stop()
        const said = await transcribe(base64, mime)
        setBusy(false)
        if (said) await send(said)
      } catch (e) {
        setError(friendly(e))
        setBusy(false)
      }
    } else {
      try {
        recRef.current = await startRecording()
        setRecording(true)
      } catch {
        setError("Couldn't access the mic. You can type your answer instead.")
      }
    }
  }

  async function finish(level: string) {
    await patchProfile({
      level,
      settings: { ...(profile?.settings ?? {}), placed: true },
    })
    nav('/')
  }

  return (
    <div className="flex h-dvh flex-col bg-gradient-to-b from-sand/40 to-cream">
      <header className="flex items-center gap-3 border-b border-sand/70 bg-cream/70 px-4 py-2.5 backdrop-blur">
        <Avatar name="Lucía" size={34} />
        <div className="leading-tight">
          <p className="text-sm font-semibold text-ink">Profe Lucía</p>
          <p className="text-[11px] text-clay">Quick placement chat · ~5 questions</p>
        </div>
        <button
          onClick={() => finish(profile?.level ?? 'A1')}
          className="ml-auto text-xs font-medium text-clay underline"
        >
          Skip
        </button>
      </header>

      <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
        <div className="mx-auto mb-1 max-w-[88%] rounded-2xl border border-sand bg-white/70 p-3 text-center text-xs leading-relaxed text-clay">
          👋 Have a short chat with the tutor so we can find your level. Answer in <span className="font-semibold text-ink">Spanish</span> if you can — even a word or two. It's totally okay to make mistakes!
        </div>

        {turns.map((t, i) => (
          <Bubble key={i} turn={t} />
        ))}
        {busy && !result && <TypingDots />}
        {error && <p className="text-center text-sm text-terracotta-dark">{error}</p>}
        {result && <ResultCard result={result} onStart={() => finish(result.level)} />}
        <div ref={bottomRef} />
      </div>

      {!result && (
        <div className="border-t border-sand bg-cream/95 px-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] pt-3 backdrop-blur">
          <div className="flex items-end gap-2">
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && send(text)}
              placeholder={recording ? 'Listening…' : 'Type your answer…'}
              disabled={busy || recording}
              className="h-11 flex-1 rounded-full border border-sand bg-white px-4 text-[15px] outline-none focus:border-terracotta disabled:opacity-60"
            />
            <button
              onClick={toggleMic}
              disabled={busy}
              aria-label="Speak"
              className={`grid h-11 w-11 shrink-0 place-items-center rounded-full text-white transition active:scale-95 disabled:opacity-40 ${
                recording ? 'recording-ring bg-terracotta-dark' : 'bg-agave'
              }`}
            >
              {recording ? <span className="h-4 w-4 rounded bg-white" /> : <MicIcon />}
            </button>
            <button
              onClick={() => send(text)}
              disabled={busy || !text.trim()}
              aria-label="Send"
              className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-terracotta text-white transition active:scale-95 disabled:opacity-40"
            >
              <SendIcon />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

function Bubble({ turn }: { turn: Turn }) {
  const mine = turn.role === 'user'
  return (
    <div className={`flex items-end gap-2 ${mine ? 'justify-end' : 'justify-start'} fade-up`}>
      {!mine && <Avatar name="Lucía" size={28} />}
      <div className={`flex max-w-[78%] flex-col gap-1 ${mine ? 'items-end' : 'items-start'}`}>
        <div
          className={`rounded-2xl px-4 py-2.5 text-[15px] leading-snug shadow-sm ${
            mine ? 'rounded-br-md bg-terracotta text-white' : 'rounded-bl-md bg-white text-ink'
          }`}
        >
          {turn.content}
        </div>
        {!mine && turn.translation && <span className="px-1 text-xs italic text-clay">{turn.translation}</span>}
        {!mine && turn.hint && (
          <span className="rounded-lg bg-marigold/15 px-2 py-1 text-[11px] text-terracotta-dark">💡 {turn.hint}</span>
        )}
      </div>
    </div>
  )
}

function ResultCard({ result, onStart }: { result: PlacementAssess; onStart: () => void }) {
  return (
    <div className="fade-up mx-auto mt-2 w-full max-w-sm rounded-3xl border border-sand bg-white p-6 text-center shadow-md">
      <Confetti count={28} />
      <p className="text-xs font-semibold uppercase tracking-wide text-clay">Your starting level</p>
      <p className="pop-in font-display text-5xl font-semibold text-terracotta">{result.level}</p>
      <p className="mb-3 text-sm font-medium text-ink">{LEVEL_BLURB[result.level] ?? ''}</p>
      <p className="mb-5 text-sm leading-relaxed text-clay">{result.summary_en}</p>
      <button
        onClick={onStart}
        className="w-full rounded-2xl bg-terracotta py-3.5 font-semibold text-white shadow-sm active:scale-[0.99]"
      >
        Start learning →
      </button>
    </div>
  )
}

function TypingDots() {
  return (
    <div className="flex items-end gap-2">
      <Avatar name="Lucía" size={28} />
      <div className="flex gap-1 rounded-2xl rounded-bl-md bg-white px-4 py-3 shadow-sm">
        {[0, 1, 2].map((i) => (
          <span key={i} className="h-2 w-2 animate-bounce rounded-full bg-clay/50" style={{ animationDelay: `${i * 0.15}s` }} />
        ))}
      </div>
    </div>
  )
}

function MicIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
      <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
      <line x1="12" y1="19" x2="12" y2="23" />
    </svg>
  )
}
function SendIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  )
}

function friendly(e: unknown) {
  const m = String(e instanceof Error ? e.message : e)
  if (m.includes('ANTHROPIC')) return "The tutor isn't set up on the server yet."
  if (m.includes('ELEVENLABS')) return "Voice isn't set up yet — you can still type."
  return 'Something went wrong — try again.'
}
