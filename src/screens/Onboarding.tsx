import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../store'

const GOALS = [
  { key: 'travel', label: 'Travel', emoji: '✈️' },
  { key: 'family', label: 'Family', emoji: '👨‍👩‍👧' },
  { key: 'work', label: 'Work', emoji: '💼' },
  { key: 'culture', label: 'Culture', emoji: '🎬' },
]
export function Onboarding() {
  const { patchProfile } = useApp()
  const nav = useNavigate()
  const [name, setName] = useState('')
  const [goal, setGoal] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  async function finish() {
    setSaving(true)
    // Level is a placeholder; the placement chat sets the real one next.
    await patchProfile({ display_name: name || null, goal, level: 'A1' })
    nav('/placement')
  }

  return (
    <div className="flex min-h-dvh flex-col px-6 pt-12 pb-8">
      <h1 className="font-display text-3xl font-semibold text-ink">
        Welcome! <span className="text-clay">/ ¡Bienvenido!</span>
      </h1>
      <p className="mb-8 text-clay">Let's learn real Mexican Spanish — by speaking. First, a few quick questions.</p>

      <label className="mb-2 text-sm font-semibold text-ink">What should we call you?</label>
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Your name"
        className="mb-6 rounded-2xl border border-sand bg-white px-4 py-3 outline-none focus:border-terracotta"
      />

      <p className="mb-2 text-sm font-semibold text-ink">Why do you want to learn Spanish?</p>
      <div className="mb-6 grid grid-cols-2 gap-2">
        {GOALS.map((g) => (
          <button
            key={g.key}
            onClick={() => setGoal(g.key)}
            className={`rounded-2xl border px-4 py-4 text-left font-medium transition ${
              goal === g.key ? 'border-terracotta bg-terracotta/10 text-terracotta-dark' : 'border-sand bg-white text-ink'
            }`}
          >
            <span className="mr-2 text-xl">{g.emoji}</span>
            {g.label}
          </button>
        ))}
      </div>

      <div className="mb-8 flex items-start gap-3 rounded-2xl bg-agave/10 p-4">
        <span className="text-xl">🎙️</span>
        <p className="text-sm leading-relaxed text-ink">
          No need to guess your level — next you'll have a <span className="font-semibold">short chat with a tutor</span> who
          figures it out for you. Answer in Spanish if you can, or just say a few words.
        </p>
      </div>

      <button
        onClick={finish}
        disabled={saving || !goal}
        className="mt-auto rounded-2xl bg-terracotta py-4 font-semibold text-white shadow-sm transition active:scale-[0.99] disabled:opacity-50"
      >
        {saving ? 'Saving…' : !goal ? 'Pick a goal to continue' : 'Find my level →'}
      </button>
    </div>
  )
}
