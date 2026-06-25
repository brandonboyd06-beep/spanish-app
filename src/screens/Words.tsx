import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getScenario, speak, markStageDone } from '../lib/api'
import { useApp } from '../store'
import { STAGE_XP, REPEAT_XP } from '../lib/stages'
import { Confetti } from '../components/Confetti'
import type { Scenario, KeyWord } from '../types'

export function Words() {
  const { slug } = useParams()
  const nav = useNavigate()
  const awardXp = useApp((s) => s.awardXp)
  const [scenario, setScenario] = useState<Scenario | null>(null)
  const [words, setWords] = useState<KeyWord[]>([])
  const [i, setI] = useState(0)
  const [revealed, setRevealed] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [doneScreen, setDoneScreen] = useState(false)

  useEffect(() => {
    ;(async () => {
      if (!slug) return
      const sc = await getScenario(slug)
      setScenario(sc)
      setWords(sc.key_words ?? [])
    })()
  }, [slug])

  const back = () => nav(scenario ? `/scenario/${scenario.slug}` : '/')

  async function play(w: string) {
    setPlaying(true)
    try {
      await speak(w)
    } finally {
      setPlaying(false)
    }
  }

  function next() {
    if (i + 1 >= words.length) {
      if (scenario) {
        markStageDone(scenario.id, 'words')
          .then((r) => awardXp(r.newly ? STAGE_XP.words : REPEAT_XP))
          .catch(() => {})
      }
      setDoneScreen(true)
    } else {
      setRevealed(false)
      setI((n) => n + 1)
    }
  }

  if (!scenario) return <div className="grid h-dvh place-items-center text-clay">Loading…</div>

  if (doneScreen) {
    return (
      <div className="flex h-dvh flex-col items-center justify-center gap-5 px-8 text-center">
        <Confetti count={24} />
        <div className="pop-in text-6xl">🎉</div>
        <h1 className="font-display text-2xl font-semibold text-ink">{words.length} words down!</h1>
        <p className="text-sm text-clay">Now you'll hear these inside real phrases. Ready for the next rung?</p>
        <button onClick={back} className="w-full max-w-xs rounded-2xl bg-terracotta py-3.5 font-semibold text-white active:scale-[0.99]">
          Back to the ladder →
        </button>
      </div>
    )
  }

  const w = words[i]
  if (!w) {
    return (
      <div className="grid h-dvh place-items-center px-8 text-center text-clay">
        No words for this scene yet.
      </div>
    )
  }

  return (
    <div className="flex h-dvh flex-col px-5 pt-6 pb-8">
      <div className="mb-6 flex items-center gap-3">
        <button onClick={back} className="text-sm font-medium text-clay">✕</button>
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-sand">
          <div className="h-full bg-agave transition-all" style={{ width: `${(i / words.length) * 100}%` }} />
        </div>
        <span className="text-xs font-semibold text-clay">{i + 1}/{words.length}</span>
      </div>

      <p className="mb-4 text-center text-xs font-semibold uppercase tracking-wide text-clay">Key word</p>

      <div className="flex flex-1 flex-col items-center justify-center">
        <button
          onClick={() => play(w.es)}
          className="flex flex-col items-center gap-3 rounded-3xl border border-sand bg-white px-10 py-10 shadow-sm active:scale-[0.99]"
        >
          <span className="font-display text-5xl font-semibold text-terracotta">{w.es}</span>
          <span className="flex items-center gap-1.5 text-sm font-medium text-agave">
            {playing ? <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-agave/40 border-t-agave" /> : '▶'}
            Tap to listen
          </span>
          {revealed && <span className="fade-up border-t border-sand pt-3 text-lg text-ink">{w.en}</span>}
        </button>
      </div>

      {revealed ? (
        <button onClick={next} className="rounded-2xl bg-terracotta py-4 font-semibold text-white active:scale-[0.99]">
          {i + 1 >= words.length ? 'Finish' : 'Next word →'}
        </button>
      ) : (
        <button onClick={() => setRevealed(true)} className="rounded-2xl bg-night py-4 font-semibold text-white active:scale-[0.99]">
          What does it mean?
        </button>
      )}
    </div>
  )
}
