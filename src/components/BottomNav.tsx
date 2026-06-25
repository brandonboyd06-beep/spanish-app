import { NavLink } from 'react-router-dom'
import { useApp } from '../store'

const tabs = [
  { to: '/', label: 'Home', icon: HomeIcon, end: true },
  { to: '/listen', label: 'Listen', icon: HeadphonesIcon },
  { to: '/review', label: 'Review', icon: CardsIcon },
]

export function BottomNav() {
  const dueCount = useApp((s) => s.dueCount)
  return (
    <nav className="sticky bottom-0 z-20 border-t border-sand bg-cream/95 backdrop-blur pb-[env(safe-area-inset-bottom)]">
      <div className="mx-auto flex max-w-md">
        {tabs.map((t) => (
          <NavLink
            key={t.to}
            to={t.to}
            end={t.end}
            className={({ isActive }) =>
              `relative flex flex-1 flex-col items-center gap-1 py-2.5 text-xs font-medium transition ${
                isActive ? 'text-terracotta' : 'text-clay'
              }`
            }
          >
            <t.icon />
            {t.label}
            {t.to === '/review' && dueCount > 0 && (
              <span className="absolute right-7 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-terracotta px-1 text-[10px] font-bold text-white">
                {dueCount}
              </span>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}

function HomeIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 9.5 12 3l9 6.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />
    </svg>
  )
}
function HeadphonesIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 14v-2a9 9 0 0 1 18 0v2" />
      <rect x="2" y="14" width="5" height="7" rx="1.5" />
      <rect x="17" y="14" width="5" height="7" rx="1.5" />
    </svg>
  )
}
function CardsIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="5" width="14" height="14" rx="2" />
      <path d="M21 7v11a2 2 0 0 1-2 2H8" />
    </svg>
  )
}
