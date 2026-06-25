// Persona avatar — a warm colored disc with the character's initial.
// Gives each NPC a face so the conversation feels like talking to a person.

const TONES = [
  { bg: '#d2603a' },
  { bg: '#3f7d5c' },
  { bg: '#e8a83a' },
  { bg: '#c0426b' },
  { bg: '#8a6d54' },
]

function toneFor(name: string) {
  let h = 0
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0
  return TONES[h % TONES.length]
}

export function Avatar({ name, size = 36 }: { name: string; size?: number }) {
  const tone = toneFor(name || '?')
  const initial = (name || '?').trim().charAt(0).toUpperCase()
  return (
    <div
      className="grid shrink-0 place-items-center rounded-full font-semibold text-white shadow-sm"
      style={{ width: size, height: size, background: tone.bg, fontSize: size * 0.42 }}
      aria-hidden
    >
      {initial}
    </div>
  )
}
