import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../store'
import { getScenarios, getProgress } from '../lib/api'
import { PapelPicado } from '../components/PapelPicado'
import { STAGES } from '../lib/stages'
import type { Scenario, Progress } from '../types'

export function Home() {
  const { profile, dueCount, refreshDue, signOut } = useApp()
  const nav = useNavigate()
  const [scenarios, setScenarios] = useState<Scenario[]>([])
  const [progress, setProgress] = useState<Record<string, Progress>>({})
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    ;(async () => {
      const [scs, prog] = await Promise.all([getScenarios(), getProgress()])
      setScenarios(scs)
      const map: Record<string, Progress> = {}
      for (const p of prog) if (p.scenario_id) map[p.scenario_id] = p
      setProgress(map)
      setLoading(false)
      refreshDue()
    })()
  }, [refreshDue])

  const completed = Object.values(progress).filter((p) => p.status === 'completed').length
  // "Next" = first scenario the learner hasn't fully completed.
  const nextId = scenarios.find((s) => (progress[s.id]?.status ?? 'not_started') !== 'completed')?.id

  return (
    <div className="px-5 pb-6 pt-3">
      <PapelPicado className="-mx-5 mb-5" />
      <header className="mb-6 flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-clay">
            Hey{profile?.display_name ? `, ${profile.display_name}` : ''} 👋
          </p>
          <h1 className="font-display text-3xl font-semibold text-ink">Ready to practice?</h1>
        </div>
        <button onClick={() => signOut()} className="mt-1 shrink-0 text-xs font-medium text-clay underline">
          Sign out
        </button>
      </header>

      <div className="mb-6 flex gap-3">
        <Stat label="Streak" value={`${profile?.streak_count ?? 0} 🔥`} />
        <Stat label="XP" value={`${(profile?.xp ?? 0).toLocaleString()} ⭐`} />
        <Stat label="Level" value={profile?.level ?? 'A1'} />
      </div>

      {dueCount > 0 && (
        <button
          onClick={() => nav('/review')}
          className="mb-6 flex w-full items-center justify-between rounded-2xl bg-agave px-5 py-4 text-left text-white shadow-sm active:scale-[0.99]"
        >
          <div>
            <p className="font-semibold">Daily review</p>
            <p className="text-sm text-white/80">
              {dueCount} phrase{dueCount > 1 ? 's' : ''} to review
            </p>
          </div>
          <Arrow />
        </button>
      )}

      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-clay">Scenes · pick one to practice</h2>
      {loading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-2xl bg-sand/60" />
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {scenarios.map((s, idx) => {
            const p = progress[s.id]
            const doneStages = new Set(p?.completed_stages ?? [])
            const isNext = s.id === nextId
            const isComplete = p?.status === 'completed'
            return (
              <button
                key={s.id}
                onClick={() => nav(`/scenario/${s.slug}`)}
                style={{ animationDelay: `${idx * 45}ms` }}
                className={`fade-up flex w-full items-center gap-4 rounded-2xl border bg-white px-4 py-4 text-left transition active:scale-[0.99] hover:-translate-y-0.5 hover:shadow-md ${
                  isNext ? 'border-terracotta/50 shadow-md ring-1 ring-terracotta/20' : 'border-sand shadow-sm'
                }`}
              >
                <div
                  className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl text-xl ${
                    isNext ? 'bg-terracotta/10' : tintFor(s.function)
                  }`}
                >
                  {isComplete ? '✅' : emojiFor(s.function)}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="truncate font-semibold text-ink">{s.title}</p>
                    {isNext && (
                      <span className="shrink-0 rounded-full bg-terracotta px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                        {completed > 0 ? 'Next' : 'Start here'}
                      </span>
                    )}
                  </div>
                  <p className="truncate text-sm text-clay">{s.title_en}</p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1.5">
                  <div className="flex gap-1">
                    {STAGES.map((st) => (
                      <span
                        key={st.key}
                        className={`h-1.5 w-1.5 rounded-full ${doneStages.has(st.key) ? 'bg-agave' : 'bg-sand'}`}
                      />
                    ))}
                  </div>
                </div>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex-1 rounded-2xl border border-sand bg-white px-3 py-3 text-center shadow-sm">
      <p className="text-lg font-bold text-ink">{value}</p>
      <p className="text-[11px] font-medium uppercase tracking-wide text-clay">{label}</p>
    </div>
  )
}

function emojiFor(fn: string) {
  return (
    {
      introductions: '👋',
      survival: '🆘',
      ordering: '🌮',
      smalltalk: '💬',
      directions: '🧭',
      transaction: '💰',
      medical: '🩺',
      work: '💼',
      debate: '💭',
      complaint: '📣',
    } as Record<string, string>
  )[fn] ?? '🗣️'
}

// Coordinated warm tints per category — playful rhythm, still one cohesive palette.
function tintFor(fn: string) {
  return (
    {
      introductions: 'bg-marigold/20',
      survival: 'bg-rosa/15',
      ordering: 'bg-terracotta/12',
      smalltalk: 'bg-agave/15',
      directions: 'bg-night/8',
      transaction: 'bg-marigold/15',
      medical: 'bg-rosa/15',
      work: 'bg-night/8',
      debate: 'bg-agave/15',
      complaint: 'bg-terracotta/12',
    } as Record<string, string>
  )[fn] ?? 'bg-sand'
}

function Arrow() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  )
}
