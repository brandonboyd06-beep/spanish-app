import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { PapelPicado } from '../components/PapelPicado'

type Mode = 'signin' | 'signup'

export function Auth() {
  const [mode, setMode] = useState<Mode>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [checkEmail, setCheckEmail] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setBusy(true)
    try {
      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({ email, password })
        if (error) throw error
        // Email confirmation is required on this project → no session yet.
        if (!data.session) {
          setCheckEmail(true)
          return
        }
        // (If confirmation is ever disabled, the auth listener takes over.)
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) throw error
      }
    } catch (err) {
      setError(friendly(err))
    } finally {
      setBusy(false)
    }
  }

  if (checkEmail) {
    return (
      <div className="grid min-h-dvh place-items-center bg-cream px-8 text-center">
        <div className="flex max-w-sm flex-col items-center gap-3">
          <div className="text-5xl">📬</div>
          <h1 className="font-display text-2xl font-semibold text-ink">
            Check your email
          </h1>
          <p className="text-sm text-clay">
            We sent a confirmation link to <span className="font-semibold text-ink">{email}</span>. Open it, then
            come back here to log in.
          </p>
          <button
            onClick={() => {
              setCheckEmail(false)
              setMode('signin')
            }}
            className="mt-2 rounded-2xl bg-terracotta px-5 py-2.5 font-semibold text-white"
          >
            I've confirmed · Log in
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="relative flex min-h-dvh flex-col justify-center bg-cream px-7">
      <PapelPicado className="absolute inset-x-0 top-0" />
      <div className="mx-auto w-full max-w-sm">
        <div className="mb-8 text-center">
          <div className="pop-in mx-auto mb-3 grid h-16 w-16 place-items-center rounded-2xl bg-terracotta font-display text-4xl text-white shadow-md">¡</div>
          <h1 className="font-display text-4xl font-semibold text-ink">
            Órale
          </h1>
          <p className="text-sm text-clay">Learn real Mexican Spanish — by speaking.</p>
        </div>

        <form onSubmit={submit} className="space-y-3">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            autoComplete="email"
            className="w-full rounded-2xl border border-sand bg-white px-4 py-3 outline-none focus:border-terracotta"
          />
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
            className="w-full rounded-2xl border border-sand bg-white px-4 py-3 outline-none focus:border-terracotta"
          />
          {error && <p className="text-sm text-terracotta-dark">{error}</p>}
          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-2xl bg-terracotta py-3.5 font-semibold text-white shadow-sm active:scale-[0.99] disabled:opacity-50"
          >
            {busy ? '…' : mode === 'signup' ? 'Create account' : 'Log in'}
          </button>
        </form>

        <button
          onClick={() => {
            setMode((m) => (m === 'signin' ? 'signup' : 'signin'))
            setError(null)
          }}
          className="mt-5 w-full text-center text-sm text-clay"
        >
          {mode === 'signin' ? 'New here? ' : 'Already have an account? '}
          <span className="font-semibold text-terracotta">
            {mode === 'signin' ? 'Create account' : 'Log in'}
          </span>
        </button>

        <p className="mt-6 text-center text-xs leading-relaxed text-clay/80">
          The app is in English. The <span className="font-semibold text-clay">Spanish starts when you start talking.</span>
        </p>
      </div>
    </div>
  )
}

function friendly(err: unknown): string {
  const m = String(err instanceof Error ? err.message : err)
  if (m.includes('Invalid login')) return 'Wrong email or password.'
  if (m.includes('Email not confirmed')) return "You haven't confirmed your email yet — check your inbox."
  if (m.includes('already registered')) return 'That email already has an account. Log in instead.'
  if (m.includes('Password')) return 'Password must be at least 6 characters.'
  if (m.includes('invalid')) return "That email doesn't look valid."
  return m
}
