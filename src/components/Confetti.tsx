// A lightweight, dependency-free confetti burst for celebratory moments.
const COLORS = ['#d2603a', '#3f7d5c', '#e8a83a', '#c0426b', '#fdf6ec']

export function Confetti({ count = 36 }: { count?: number }) {
  // Deterministic-ish scatter without Math.random (kept simple & SSR-safe).
  const pieces = Array.from({ length: count }, (_, i) => {
    const left = (i * 97) % 100
    const delay = (i % 10) * 0.12
    const duration = 2.4 + ((i * 13) % 12) / 10
    const color = COLORS[i % COLORS.length]
    const size = 6 + ((i * 7) % 6)
    const rounded = i % 3 === 0
    return { left, delay, duration, color, size, rounded, i }
  })
  return (
    <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden" aria-hidden>
      {pieces.map((p) => (
        <span
          key={p.i}
          style={{
            position: 'absolute',
            top: 0,
            left: `${p.left}%`,
            width: p.size,
            height: p.size * 1.4,
            background: p.color,
            borderRadius: p.rounded ? '50%' : '2px',
            animation: `confetti-fall ${p.duration}s linear ${p.delay}s infinite`,
          }}
        />
      ))}
    </div>
  )
}
