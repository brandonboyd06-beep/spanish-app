import type { Register } from '../types'

const MAP: Record<Register, { label: string; cls: string }> = {
  formal: { label: 'formal', cls: 'bg-night/10 text-night' },
  neutral: { label: 'neutral', cls: 'bg-clay/15 text-clay' },
  casual: { label: 'casual', cls: 'bg-rosa/15 text-rosa' },
  vulgar: { label: 'fuerte ⚠', cls: 'bg-terracotta/20 text-terracotta-dark' },
}

export function RegisterBadge({ register }: { register: Register }) {
  const m = MAP[register] ?? MAP.neutral
  return (
    <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${m.cls}`}>
      {m.label}
    </span>
  )
}
