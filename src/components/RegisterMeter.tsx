import type { Register } from '../types'

const STOPS: { key: Register; label: string; color: string }[] = [
  { key: 'formal', label: 'Formal', color: '#0f172a' },
  { key: 'neutral', label: 'Neutral', color: '#8a6d54' },
  { key: 'casual', label: 'Casual', color: '#c0426b' },
  { key: 'vulgar', label: 'Strong', color: '#b04a28' },
]

/** A little formal ↔ strong meter showing where a phrase sits. */
export function RegisterMeter({ register }: { register: Register }) {
  const activeIdx = Math.max(0, STOPS.findIndex((s) => s.key === register))
  const active = STOPS[activeIdx]
  return (
    <div className="flex items-center gap-2">
      <div className="flex flex-1 gap-1">
        {STOPS.map((s, i) => (
          <div
            key={s.key}
            className="h-1.5 flex-1 rounded-full transition-colors"
            style={{ background: i <= activeIdx ? active.color : 'rgba(138,109,84,0.18)' }}
          />
        ))}
      </div>
      <span className="text-[11px] font-bold uppercase tracking-wide" style={{ color: active.color }}>
        {active.label}
        {register === 'vulgar' && ' ⚠'}
      </span>
    </div>
  )
}
