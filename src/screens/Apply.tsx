import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { getScenario, getChunks, chat, grade, transcribe, speak, markScenarioProgress, markStageDone } from '../lib/api'
import { useApp } from '../store'
import { MicButton } from '../components/MicButton'
import { Avatar } from '../components/Avatar'
import { Confetti } from '../components/Confetti'
import { RegisterMeter } from '../components/RegisterMeter'
import { STAGE_XP, REPEAT_XP, CHUNK_XP, CHUNK_XP_CAP } from '../lib/stages'
import type { Chunk, Scenario, Grade, ChatTurn } from '../types'

export function Apply() {
  const { slug } = useParams()
  const [params] = useSearchParams()
  const native = params.get('native') === '1'
  const nav = useNavigate()
  const { refreshDue, awardXp } = useApp()
  const [scenario, setScenario] = useState<Scenario | null>(null)
  const [chunks, setChunks] = useState<Chunk[]>([])
  const [turns, setTurns] = useState<ChatTurn[]>([])
  const [showTrans, setShowTrans] = useState(false)
  const [busy, setBusy] = useState(false)
  const [ended, setEnded] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [text, setText] = useState('')
  const bottomRef = useRef<HTMLDivElement>(null)

  const level = useApp((s) => s.profile?.level ?? 'A1')

  useEffect(() => {
    ;(async () => {
      if (!slug) return
      const sc = await getScenario(slug)
      setScenario(sc)
      setChunks(await getChunks(sc.target_chunk_ids))
      if (sc.opening_line) {
        setTurns([{ role: 'assistant', content: sc.opening_line, translation: sc.opening_line_en ?? '' }])
        speak(sc.opening_line, sc.persona?.voice_id).catch(() => {})
      }
      markScenarioProgress(sc.id, { status: 'in_progress' }).catch(() => {})
    })()
  }, [slug])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [turns])

  const targetChunks = chunks.map((c) => ({ text: c.text, gloss_en: c.gloss_en }))

  async function handleAudio(base64: string, mime: string) {
    if (!scenario) return
    setBusy(true)
    try {
      const userText = await transcribe(base64, mime)
      if (!userText) {
        setError("I didn't catch that — try again.")
        setBusy(false)
        return
      }
      await sendUtterance(userText)
    } catch (e) {
      setError(friendlyErr(e))
      setBusy(false)
    }
  }

  async function sendUtterance(userText: string) {
    if (!scenario) return
    setError(null)
    setBusy(true)
    try {
      const lastNpc = [...turns].reverse().find((t) => t.role === 'assistant')?.content ?? ''
      const history = turns.map((t) => ({ role: t.role, content: t.content }))

      // optimistic user bubble
      setTurns((t) => [...t, { role: 'user', content: userText, grade: null }])

      // reply + grade in parallel
      const [replyObj, g] = await Promise.all([
        chat({
          scenario: {
            title: scenario.title,
            description: scenario.description,
            persona: scenario.persona,
            success_criteria: scenario.success_criteria,
          },
          targetChunks,
          level,
          history,
          userText,
          native,
        }),
        grade({
          scenario: { title: scenario.title, description: scenario.description },
          targetChunks,
          level,
          npcLine: lastNpc,
          userText,
        }).catch(() => null),
      ])

      // attach grade to the user's turn
      setTurns((t) => {
        const copy = [...t]
        for (let i = copy.length - 1; i >= 0; i--) {
          if (copy[i].role === 'user') {
            copy[i] = { ...copy[i], grade: g }
            break
          }
        }
        return [
          ...copy,
          {
            role: 'assistant',
            content: replyObj.reply,
            translation: replyObj.reply_en,
            register: replyObj.register,
            decoded: replyObj.decoded,
            notes: replyObj.notes,
          },
        ]
      })
      speak(replyObj.reply, scenario.persona?.voice_id).catch(() => {})
    } catch (e) {
      setError(friendlyErr(e))
    } finally {
      setBusy(false)
    }
  }

  async function endConversation() {
    if (!scenario) return
    const used = new Set<string>()
    turns.forEach((t) => t.grade?.chunks_used?.forEach((c) => used.add(c)))
    await markScenarioProgress(scenario.id, {
      chunks_used_spontaneously: used.size,
    }).catch(() => {})
    // Mark the rung complete (and the scenario, since roleplay/native finishes it).
    const stageKey = native ? 'native' : 'roleplay'
    const res = await markStageDone(scenario.id, stageKey).catch(() => ({ newly: false }))
    // Output-weighted XP: full the first time, a little for re-practice, plus a
    // bonus for each target chunk used spontaneously this conversation.
    const base = res.newly ? STAGE_XP[stageKey] : REPEAT_XP
    const bonus = Math.min(used.size * CHUNK_XP, CHUNK_XP_CAP)
    awardXp(base + bonus)
    refreshDue()
    setEnded(true)
  }

  if (!scenario) return <div className="grid h-dvh place-items-center text-clay">Loading…</div>

  if (ended)
    return <Summary scenario={scenario} turns={turns} native={native} onHome={() => nav(`/scenario/${scenario.slug}`)} />

  return (
    <div className="flex h-dvh flex-col bg-gradient-to-b from-sand/40 to-cream">
      <header className="flex items-center justify-between border-b border-sand/70 bg-cream/70 px-4 py-2.5 backdrop-blur">
        <button onClick={() => nav(`/scenario/${scenario.slug}`)} className="grid h-8 w-8 place-items-center rounded-full text-base text-clay hover:bg-sand/60">✕</button>
        <div className="flex items-center gap-2.5">
          <Avatar name={scenario.persona?.name ?? '?'} size={34} />
          <div className="text-left leading-tight">
            <p className="text-sm font-semibold text-ink">{scenario.persona?.name}</p>
            <p className="text-[11px] text-clay">
              {native ? <span className="font-semibold text-terracotta">🔥 Native speed</span> : scenario.persona?.role}
            </p>
          </div>
        </div>
        <button
          onClick={() => setShowTrans((v) => !v)}
          className={`rounded-full px-3 py-1.5 text-xs font-bold tracking-wide transition ${showTrans ? 'bg-night text-white' : 'bg-white text-clay shadow-sm'}`}
        >
          EN
        </button>
      </header>

      <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
        {turns.map((t, i) => (
          <Bubble key={i} turn={t} showTrans={showTrans} personaName={scenario.persona?.name ?? '?'} />
        ))}
        {!turns.some((t) => t.role === 'user') && !busy && (
          native ? <NativeIntro /> : (
            <div className="mx-auto mt-2 max-w-[88%] rounded-2xl border border-sand bg-white/70 p-3 text-center text-xs leading-relaxed text-clay">
              🎙️ Tap the mic and reply out loud in Spanish. Stuck on what they said? Tap{' '}
              <span className="font-semibold text-ink">EN</span> (top right) to translate. You'll get gentle tips after each turn.
            </div>
          )
        )}
        {busy && <TypingDots />}
        {error && <p className="text-center text-sm text-terracotta-dark">{error}</p>}
        <div ref={bottomRef} />
      </div>

      <div className="border-t border-sand bg-cream/95 px-4 pb-[calc(env(safe-area-inset-bottom)+1rem)] pt-4 backdrop-blur">
        <MicButton onAudio={handleAudio} disabled={busy} />
        <div className="mt-3 flex items-center gap-2">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && text.trim() && !busy) {
                const t = text.trim()
                setText('')
                sendUtterance(t)
              }
            }}
            placeholder="…or type your reply"
            disabled={busy}
            className="h-10 flex-1 rounded-full border border-sand bg-white px-4 text-sm outline-none focus:border-terracotta disabled:opacity-60"
          />
          <button
            onClick={() => {
              const t = text.trim()
              if (!t || busy) return
              setText('')
              sendUtterance(t)
            }}
            disabled={busy || !text.trim()}
            aria-label="Send"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-terracotta text-white active:scale-95 disabled:opacity-40"
          >
            ↑
          </button>
        </div>
        {turns.some((t) => t.role === 'user') && (
          <button onClick={endConversation} className="mt-3 w-full text-center text-sm font-medium text-clay underline">
            End conversation
          </button>
        )}
      </div>
    </div>
  )
}

function Bubble({ turn, showTrans, personaName }: { turn: ChatTurn; showTrans: boolean; personaName: string }) {
  const mine = turn.role === 'user'
  const canDecode = !mine && ((turn.notes?.length ?? 0) > 0 || (turn.decoded && turn.decoded !== turn.content))
  return (
    <div className={`flex items-end gap-2 ${mine ? 'justify-end' : 'justify-start'} fade-up`}>
      {!mine && <Avatar name={personaName} size={28} />}
      <div className={`max-w-[80%] ${mine ? 'items-end' : 'items-start'} flex flex-col gap-1`}>
        <div
          className={`rounded-2xl px-4 py-2.5 text-[15px] leading-snug shadow-sm ${
            mine ? 'rounded-br-md bg-terracotta text-white' : 'rounded-bl-md bg-white text-ink'
          }`}
        >
          {turn.content}
        </div>
        {mine && turn.grade && <FeedbackChip grade={turn.grade} />}
        {showTrans && !mine && turn.translation && (
          <span className="px-1 text-xs italic text-clay">{turn.translation}</span>
        )}
        {canDecode && <DecodePanel turn={turn} />}
      </div>
    </div>
  )
}

function DecodePanel({ turn }: { turn: ChatTurn }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="w-full">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-1 rounded-full bg-night/5 px-2.5 py-1 text-[11px] font-semibold text-night/70"
      >
        🔍 {open ? 'Hide' : 'Decode'}
      </button>
      {open && (
        <div className="mt-1 space-y-2.5 rounded-xl border border-sand bg-white p-3 text-left text-xs">
          {turn.register && (
            <div>
              <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-clay">How it sounds</p>
              <RegisterMeter register={turn.register} />
            </div>
          )}
          {turn.decoded && turn.decoded !== turn.content && (
            <p>
              <span className="font-semibold text-agave">Said clearly: </span>
              <span className="text-ink">{turn.decoded}</span>
            </p>
          )}
          {(turn.notes?.length ?? 0) > 0 && (
            <div>
              <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-clay">Slang &amp; reductions</p>
              <div className="space-y-1">
                {turn.notes!.map((n, i) => (
                  <p key={i} className="text-clay">
                    <span className="font-semibold text-terracotta-dark">{n.term}</span> → {n.plain}
                  </p>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function NativeIntro() {
  return (
    <div className="mx-auto mt-2 max-w-[90%] space-y-2 rounded-2xl border border-terracotta/30 bg-white p-3 text-xs leading-relaxed text-clay">
      <p className="text-center">
        🔥 <span className="font-semibold text-ink">Native speed.</span> This is Mexican Spanish as it's really
        spoken — fast, with slang and clipped words. Tap <span className="font-semibold text-night">🔍 Decode</span> on
        any reply to see it spelled out clearly.
      </p>
      <div className="grid grid-cols-3 gap-1 rounded-xl bg-cream/70 p-2 text-center text-[11px]">
        {[
          ['pa’', 'para'],
          ['’ta', 'está'],
          ['-ao', '-ado'],
          ['¿qué onda?', 'what’s up'],
          ['órale', 'right on'],
          ['neta', 'for real'],
        ].map(([a, b]) => (
          <span key={a} className="rounded-md bg-white px-1 py-0.5">
            <b className="text-terracotta-dark">{a}</b> → {b}
          </span>
        ))}
      </div>
    </div>
  )
}

function FeedbackChip({ grade }: { grade: Grade }) {
  const [open, setOpen] = useState(false)
  const clean = grade.errors.length === 0 && grade.register_fit === 'good'
  return (
    <div className="w-full">
      <button
        onClick={() => setOpen((v) => !v)}
        className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
          clean ? 'bg-agave/15 text-agave' : 'bg-marigold/20 text-terracotta-dark'
        }`}
      >
        {clean ? '✓ Nicely said!' : `${grade.errors.length} tip${grade.errors.length === 1 ? '' : 's'}`}
        <span className="opacity-60">· {grade.score}</span>
      </button>
      {open && (
        <div className="mt-1 space-y-2 rounded-xl border border-sand bg-white p-3 text-left text-xs">
          {grade.recast && (
            <p>
              <span className="font-semibold text-agave">More natural: </span>
              <span className="text-ink">{grade.recast}</span>
            </p>
          )}
          {grade.errors.map((e, i) => (
            <p key={i} className="text-clay">
              <span className="line-through">{e.original}</span> → <span className="font-semibold text-ink">{e.correction}</span> · {e.note_en}
            </p>
          ))}
          {grade.register_fit !== 'good' && (
            <p className="text-terracotta-dark">
              {grade.register_fit === 'too_formal' ? 'A little formal for this situation.' : 'A little casual for this situation.'}
            </p>
          )}
          <p className="text-clay">{grade.encouragement_en}</p>
        </div>
      )}
    </div>
  )
}

function TypingDots() {
  return (
    <div className="flex justify-start">
      <div className="flex gap-1 rounded-2xl rounded-bl-md bg-white px-4 py-3 shadow-sm">
        {[0, 1, 2].map((i) => (
          <span key={i} className="h-2 w-2 animate-bounce rounded-full bg-clay/50" style={{ animationDelay: `${i * 0.15}s` }} />
        ))}
      </div>
    </div>
  )
}

function Summary({
  scenario,
  turns,
  native,
  onHome,
}: {
  scenario: Scenario
  turns: ChatTurn[]
  native: boolean
  onHome: () => void
}) {
  const userTurns = turns.filter((t) => t.role === 'user')
  const scores = userTurns.map((t) => t.grade?.score).filter((s): s is number => typeof s === 'number')
  const avg = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0
  const used = new Set<string>()
  turns.forEach((t) => t.grade?.chunks_used?.forEach((c) => used.add(c)))

  return (
    <div className="flex h-dvh flex-col items-center justify-center gap-6 px-8 text-center">
      <Confetti />
      <div className="pop-in text-7xl">🎉</div>
      <div className="fade-up">
        <h1 className="font-display text-3xl font-semibold text-ink">
          You did it!
        </h1>
        <p className="mt-1 text-clay">
          {scenario.title_en} · {native ? 'native speed' : 'conversation'} cleared
        </p>
      </div>
      <div className="flex gap-3">
        <div className="rounded-2xl border border-sand bg-white px-6 py-4">
          <p className="text-2xl font-bold text-terracotta">{avg}</p>
          <p className="text-[11px] uppercase tracking-wide text-clay">Communication</p>
        </div>
        <div className="rounded-2xl border border-sand bg-white px-6 py-4">
          <p className="text-2xl font-bold text-agave">{used.size}</p>
          <p className="text-[11px] uppercase tracking-wide text-clay">Phrases used</p>
        </div>
        <div className="rounded-2xl border border-sand bg-white px-6 py-4">
          <p className="text-2xl font-bold text-marigold">{userTurns.length}</p>
          <p className="text-[11px] uppercase tracking-wide text-clay">Turns</p>
        </div>
      </div>
      <button onClick={onHome} className="w-full max-w-xs rounded-2xl bg-terracotta py-4 font-semibold text-white shadow-sm active:scale-[0.99]">
        Back to the ladder →
      </button>
    </div>
  )
}

function friendlyErr(e: unknown) {
  const m = String(e instanceof Error ? e.message : e)
  if (m.includes('ELEVENLABS')) return "Voice isn't set up on the server yet."
  if (m.includes('ANTHROPIC')) return "The tutor (Claude) isn't set up on the server yet."
  return 'Something went wrong — try again.'
}
