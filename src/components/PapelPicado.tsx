// A stylized papel picado banner — the cut-paper bunting strung up at every
// Mexican fiesta. Decorative, lightweight, on-brand.

const COLORS = ['#d2603a', '#3f7d5c', '#e8a83a', '#c0426b', '#3f7d5c', '#d2603a', '#e8a83a', '#c0426b']

export function PapelPicado({ className = '' }: { className?: string }) {
  const flagW = 46
  const gap = 4
  const count = COLORS.length
  const totalW = count * (flagW + gap)
  return (
    <div className={`sway pointer-events-none select-none ${className}`} aria-hidden>
      <svg viewBox={`0 0 ${totalW} 56`} width="100%" height="34" preserveAspectRatio="xMidYMin meet">
        {/* string */}
        <path d={`M0 4 Q ${totalW / 2} 14 ${totalW} 4`} stroke="#8a6d54" strokeWidth="1.2" fill="none" opacity="0.5" />
        {COLORS.map((c, i) => {
          const x = i * (flagW + gap) + gap / 2
          const dip = 9 * Math.sin((i / (count - 1)) * Math.PI) // follow the string sag
          const y = 4 + dip
          const cx = x + flagW / 2
          return (
            <g key={i}>
              {/* flag body with a scalloped bottom */}
              <path
                d={`M${x} ${y} h${flagW} v26 q${-flagW / 4} 10 ${-flagW / 2} 0 q${-flagW / 4} -10 ${-flagW / 2} 0 z`}
                fill={c}
                opacity="0.92"
              />
              {/* punched-out decorations (cream to read as cutouts) */}
              <circle cx={cx} cy={y + 9} r="3.4" fill="#fdf6ec" />
              <circle cx={cx - 9} cy={y + 17} r="2" fill="#fdf6ec" />
              <circle cx={cx + 9} cy={y + 17} r="2" fill="#fdf6ec" />
              <circle cx={cx} cy={y + 18} r="2" fill="#fdf6ec" />
            </g>
          )
        })}
      </svg>
    </div>
  )
}
