import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getScenario, getChunks, speak, markStageDone } from '../lib/api'
import { seedChunks } from '../lib/srs'
import { useApp } from '../store'
import { STAGE_XP, REPEAT_XP } from '../lib/stages'
import { RegisterBadge } from '../components/RegisterBadge'
import type { Chunk, Scenario } from '../types'

export function Learn() {
  const { slug } = useParams()
  const nav = useNavigate()
  const awardXp = useApp((s) => s.awardXp)
  const [scenario, setScenario] = useState<Scenario | null>(null)
  const [chunks, setChunks] = useState<Chunk[]>([])
  const [playing, setPlaying] = useState<string | null>(null)
  const [err, setErr] = useState<string | null>(null)

  useEffect(() => {
    ;(async () => {
      if (!slug) return
      const sc = await getScenario(slug)
      setScenario(sc)
      const cks = await getChunks(sc.target_chunk_ids)
      setChunks(cks)
      seedChunks(sc.target_chunk_ids).catch(() => {})
    })()
  }, [slug])

  async function play(c: Chunk) {
    setErr(null)
    setPlaying(c.id)
    try {
      await speak(c.text, scenario?.persona?.voice_id)
    } catch (e) {
      setErr(voiceErr(e))
    } finally {
      setPlaying(null)
    }
  }

  if (!scenario) {
    return <div className="grid h-dvh place-items-center text-clay">Loading…</div>
  }

  return (
    <div className="px-5 pt-6 pb-28">
      <button onClick={() => nav(`/scenario/${scenario.slug}`)} className="mb-4 text-sm font-medium text-clay">
        ← Back
      </button>

      <p className="text-sm font-semibold uppercase tracking-wide text-terracotta">{scenario.title_en}</p>
      <h1 className="mb-1 font-display text-3xl font-semibold text-ink">
        {scenario.title}
      </h1>
      <p className="mb-5 text-sm text-clay">{scenario.description}</p>

      <div className="mb-5 rounded-2xl bg-night/5 p-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-clay">Your goal</p>
        <p className="text-sm text-ink">{scenario.success_criteria}</p>
      </div>

      <h2 className="mb-1 text-sm font-semibold uppercase tracking-wide text-clay">
        Phrases for this scene
      </h2>
      <p className="mb-3 text-xs text-clay">Tap ▶ to hear each one. You'll use these when you talk.</p>
      {err && <p className="mb-3 text-sm text-terracotta-dark">{err}</p>}

      <div className="space-y-3">
        {chunks.map((c) => (
          <div key={c.id} className="rounded-2xl border border-sand bg-white p-4 shadow-sm fade-up">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="mb-1 flex items-center gap-2">
                  <p className="text-lg font-semibold text-ink">{c.text}</p>
                  <RegisterBadge register={c.register} />
                </div>
                <p className="text-sm text-clay">{c.gloss_en}</p>
              </div>
              <button
                onClick={() => play(c)}
                className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-terracotta text-white active:scale-95"
                aria-label="Escuchar"
              >
                {playing === c.id ? (
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                ) : (
                  <PlayIcon />
                )}
              </button>
            </div>
            {c.notes && <p className="mt-2 border-t border-sand pt-2 text-xs leading-relaxed text-clay">{c.notes}</p>}
          </div>
        ))}
      </div>

      <div className="fixed inset-x-0 bottom-0 mx-auto max-w-md border-t border-sand bg-cream/95 p-4 backdrop-blur pb-[calc(env(safe-area-inset-bottom)+1rem)]">
        <button
          onClick={() => {
            markStageDone(scenario.id, 'phrases')
              .then((r) => awardXp(r.newly ? STAGE_XP.phrases : REPEAT_XP))
              .catch(() => {})
            nav(`/scenario/${scenario.slug}`)
          }}
          className="w-full rounded-2xl bg-terracotta py-4 text-center font-semibold text-white shadow-sm active:scale-[0.99]"
        >
          Got these — next rung →
        </button>
      </div>
    </div>
  )
}

function voiceErr(e: unknown) {
  const m = String(e instanceof Error ? e.message : e)
  if (m.includes('ELEVENLABS')) return "Audio isn't set up yet (missing the ElevenLabs key)."
  return "Couldn't play the audio."
}

function PlayIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
      <path d="M8 5v14l11-7z" />
    </svg>
  )
}
