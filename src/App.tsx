import { useEffect } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useApp } from './store'
import { BottomNav } from './components/BottomNav'
import { Auth } from './screens/Auth'
import { XpToastView } from './components/XpToast'

export default function App() {
  const { loading, session, profile, init } = useApp()
  const location = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    init()
  }, [init])

  // Send brand-new users (no goal set yet) through onboarding once.
  useEffect(() => {
    if (!loading && profile && !profile.goal && location.pathname === '/') {
      navigate('/onboarding', { replace: true })
    }
  }, [loading, profile, location.pathname, navigate])

  // Hide chrome during immersive, full-screen modes.
  const immersive =
    location.pathname.startsWith('/apply/') ||
    location.pathname.startsWith('/words/') ||
    location.pathname === '/review' ||
    location.pathname === '/placement'

  if (loading) {
    return (
      <div className="grid min-h-dvh place-items-center bg-cream">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-[3px] border-sand border-t-terracotta" />
          <p className="text-sm text-clay">Loading…</p>
        </div>
      </div>
    )
  }

  // Not signed in → show the auth screen.
  if (!session) return <Auth />

  // Signed in but profile still loading.
  if (!profile) {
    return (
      <div className="grid min-h-dvh place-items-center bg-cream">
        <div className="h-10 w-10 animate-spin rounded-full border-[3px] border-sand border-t-terracotta" />
      </div>
    )
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col bg-cream">
      <XpToastView />
      <main className="flex-1">
        <Outlet />
      </main>
      {!immersive && <BottomNav />}
    </div>
  )
}
