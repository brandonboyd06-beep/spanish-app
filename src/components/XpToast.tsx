import { useEffect } from 'react'
import { useApp } from '../store'

/** A floating "+N XP" pill, shown app-wide whenever XP is awarded. */
export function XpToastView() {
  const toast = useApp((s) => s.xpToast)
  const clear = useApp((s) => s.clearXpToast)

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(clear, 2800)
    return () => clearTimeout(t)
  }, [toast?.id, clear, toast])

  if (!toast) return null
  return (
    <div className="pointer-events-none fixed inset-x-0 top-3 z-[60] flex justify-center px-4">
      <div
        key={toast.id}
        className="pop-in flex items-center gap-2 rounded-full bg-ink px-4 py-2 text-sm font-semibold text-cream shadow-lg"
      >
        <span className="text-marigold">+{toast.amount} XP</span>
        {toast.streakIncremented && (
          <span className="border-l border-white/20 pl-2 text-marigold">🔥 Day {toast.streak}</span>
        )}
      </div>
    </div>
  )
}
