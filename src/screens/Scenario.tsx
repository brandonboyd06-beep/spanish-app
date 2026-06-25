import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useApp } from '../store'
import { getScenario, getProgress } from '../lib/api'
import {
  STAGES,
  bandForStage,
  entryStageIndex,
  firstUnfinishedIndex,
  stageStatus,
  type StageKey,
  type StageStatus,
} from '../lib/stages'
import type { Scenario as Sc } from '../types'

const ROUTE: Record<StageKey, (slug: string) => string> = {
  words: (s) => `/words/${s}`,
  phrases: (s) => `/learn/${s}`,
  roleplay: (s) => `/apply/${s}`,
  native: (s) => `/apply/${s}?native=1`,
}

export function Scenario() {
  const { slug } = useParams()
  const nav = useNavigate()
  const level = useApp((s) => s.profile?.level ?? 'A1')
  const [scenario, setScenario] = useState<Sc | null>(null)
  const [completed, setCompleted] = useState<Set<StageKey>>(new Set())
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    ;(async () => {
      if (!slug) return
      const sc = await getScenario(slug)
      setScenario(sc)
      const prog = await getProgress()
      const mine = prog.find((p) => p.scenario_id === sc.id)
      setCompleted(new Set((mine?.completed_stages ?? []) as StageKey[]))
      setLoading(false)
    })()
  }, [slug])

  if (loading || !scenario) {
    return <div className="grid h-dvh place-items-center text-clay">Loading…</div>
  }

  const entry = entryStageIndex(level, scenario.level)
  const firstUnfinished = firstUnfinishedIndex(entry, completed)
  const doneCount = STAGES.filter((s) => completed.has(s.key)).length

  return (
    <div className="px-5 pb-24 pt-6">
      <button onClick={() => nav('/')} className="mb-4 text-sm font-medium text-clay">← Home</button>

      <p className="text-sm font-semibold uppercase tracking-wide text-terracotta">{scenario.title_en}</p>
      <h1 className="mb-1 font-display text-3xl font-semibold text-ink">{scenario.title}</h1>
      <p className="mb-4 text-sm text-clay">{scenario.description}</p>

      <div className="mb-6 flex items-center gap-3 rounded-2xl bg-agave/10 p-3">
        <div className="flex flex-1 gap-1">
          {STAGES.map((s) => (
            <div
              key={s.key}
              className={`h-1.5 flex-1 rounded-full ${completed.has(s.key) ? 'bg-agave' : 'bg-sand'}`}
            />
          ))}
        </div>
        <span className="text-xs font-semibold text-clay">{doneCount}/{STAGES.length}</span>
      </div>

      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-clay">Climb the ladder</h2>

      <div className="relative">
        {/* connector line */}
        <div className="absolute left-[27px] top-6 bottom-6 w-0.5 bg-sand" />
        <div className="space-y-3">
          {STAGES.map((stage, i) => {
            const status = stageStatus(i, entry, completed.has(stage.key), firstUnfinished)
            return (
              <Rung
                key={stage.key}
                index={i}
                label={stage.label}
                blurb={stage.blurb}
                band={bandForStage(scenario.level, i)}
                emoji={stage.emoji}
                status={status}
                onClick={() => nav(ROUTE[stage.key](scenario.slug))}
              />
            )
          })}
        </div>
      </div>
    </div>
  )
}

function Rung({
  index,
  label,
  blurb,
  band,
  emoji,
  status,
  onClick,
}: {
  index: number
  label: string
  blurb: string
  band: string
  emoji: string
  status: StageStatus
  onClick: () => void
}) {
  const done = status === 'done'
  const start = status === 'start'
  return (
    <button
      onClick={onClick}
      style={{ animationDelay: `${index * 60}ms` }}
      className={`fade-up relative z-10 flex w-full items-center gap-3 rounded-2xl border bg-white p-3 text-left transition active:scale-[0.99] hover:-translate-y-0.5 hover:shadow-md ${
        start ? 'border-terracotta/50 shadow-md ring-1 ring-terracotta/20' : 'border-sand shadow-sm'
      } ${status === 'stretch' ? 'opacity-80' : ''}`}
    >
      <div
        className={`grid h-[42px] w-[42px] shrink-0 place-items-center rounded-full text-lg ${
          done ? 'bg-agave text-white' : start ? 'bg-terracotta text-white' : 'bg-sand'
        }`}
      >
        {done ? '✓' : emoji}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <p className="font-semibold text-ink">{label}</p>
          <span className="rounded-full bg-cream px-1.5 py-0.5 text-[10px] font-bold text-clay">{band}</span>
          <StatusPill status={status} />
        </div>
        <p className="truncate text-xs text-clay">{blurb}</p>
      </div>
      <span className="shrink-0 text-clay">›</span>
    </button>
  )
}

function StatusPill({ status }: { status: StageStatus }) {
  if (status === 'start')
    return <Pill className="bg-terracotta text-white">Start here</Pill>
  if (status === 'warmup') return <Pill className="bg-clay/15 text-clay">Warm-up</Pill>
  if (status === 'stretch') return <Pill className="bg-marigold/25 text-terracotta-dark">Stretch ✨</Pill>
  return null
}

function Pill({ children, className }: { children: React.ReactNode; className: string }) {
  return (
    <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${className}`}>
      {children}
    </span>
  )
}
