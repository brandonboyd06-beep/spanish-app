import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getDueChunks, submitReview, type DueItem } from '../lib/srs'
import { RATING_LABELS } from '../lib/fsrs'
import { REVIEW_XP } from '../lib/stages'
import { speak } from '../lib/api'
import { RegisterBadge } from '../components/RegisterBadge'
import { useApp } from '../store'

export function Review() {
  const nav = useNavigate()
  const { refreshDue, awardXp } = useApp()
  const [queue, setQueue] = useState<DueItem[]>([])
  const [i, setI] = useState(0)
  const [revealed, setRevealed] = useState(false)
  const [loading, setLoading] = useState(true)
  const [done, setDone] = useState(0)
  const awarded = useRef(false)

  useEffect(() => {
    ;(async () => {
      setQueue(await getDueChunks(20))
      setLoading(false)
    })()
  }, [])

  const item = queue[i]

  // When the session runs out, award XP once for the whole batch reviewed.
  useEffect(() => {
    if (!loading && !item && done > 0 && !awarded.current) {
      awarded.current = true
      awardXp(done * REVIEW_XP)
    }
  }, [loading, item, done, awardXp])

  async function rate(rating: (typeof RATING_LABELS)[number]['rating']) {
    if (!item) return
    await submitReview(item.chunk.id, rating, item.row)
    setDone((d) => d + 1)
    refreshDue()
    setRevealed(false)
    setI((n) => n + 1)
  }

  if (loading) return <div className="grid h-dvh place-items-center text-clay">Loading…</div>

  if (!item) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-5 px-8 pt-24 text-center">
        <div className="text-6xl">{done > 0 ? '🌟' : '☕'}</div>
        <h1 className="font-display text-2xl font-semibold text-ink">
          {done > 0 ? `${done} phrase${done === 1 ? '' : 's'} reviewed!` : 'Nothing to review… yet'}
        </h1>
        <p className="text-sm text-clay">
          {done > 0
            ? "These phrases will come back right before you'd forget them."
            : 'Finish a scene to start collecting phrases to review.'}
        </p>
        <button onClick={() => nav('/')} className="rounded-2xl bg-terracotta px-6 py-3 font-semibold text-white">
          Back to home
        </button>
      </div>
    )
  }

  const c = item.chunk
  return (
    <div className="flex h-dvh flex-col px-5 pt-6 pb-6">
      <div className="mb-4 flex items-center gap-3">
        <button onClick={() => nav('/')} className="text-sm font-medium text-clay">✕</button>
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-sand">
          <div className="h-full bg-agave transition-all" style={{ width: `${(i / queue.length) * 100}%` }} />
        </div>
        <span className="text-xs font-semibold text-clay">{i + 1}/{queue.length}</span>
      </div>

      <div className="flex flex-1 flex-col items-center justify-center">
        <div className="w-full rounded-3xl border border-sand bg-white p-8 text-center shadow-sm">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-clay">
            Say this in Spanish
          </p>
          <p className="text-xl font-medium text-ink">{c.gloss_en}</p>

          {revealed && (
            <div className="mt-6 border-t border-sand pt-6 fade-up">
              <div className="mb-2 flex items-center justify-center gap-2">
                <p className="text-2xl font-semibold text-terracotta">{c.text}</p>
                <RegisterBadge register={c.register} />
              </div>
              <button onClick={() => speak(c.text).catch(() => {})} className="mt-1 text-sm font-medium text-agave underline">
                ▶ Listen
              </button>
              {c.notes && <p className="mt-3 text-xs leading-relaxed text-clay">{c.notes}</p>}
            </div>
          )}
        </div>
      </div>

      {revealed ? (
        <div className="grid grid-cols-2 gap-2">
          {RATING_LABELS.map((r) => (
            <button
              key={r.label}
              onClick={() => rate(r.rating)}
              className={`rounded-2xl py-3.5 font-semibold text-white active:scale-[0.98] ${r.tone}`}
            >
              {r.label}
            </button>
          ))}
        </div>
      ) : (
        <button
          onClick={() => setRevealed(true)}
          className="rounded-2xl bg-night py-4 font-semibold text-white active:scale-[0.99]"
        >
          Show answer
        </button>
      )}
    </div>
  )
}
