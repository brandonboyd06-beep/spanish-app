import { useState } from 'react'
import { startRecording, type Recorder } from '../lib/audio'

type Status = 'idle' | 'recording' | 'busy'

export function MicButton({
  onAudio,
  disabled,
  busyLabel = 'Thinking…',
}: {
  onAudio: (base64: string, mime: string) => Promise<void> | void
  disabled?: boolean
  busyLabel?: string
}) {
  const [status, setStatus] = useState<Status>('idle')
  const [rec, setRec] = useState<Recorder | null>(null)
  const [err, setErr] = useState<string | null>(null)

  async function begin() {
    setErr(null)
    try {
      const r = await startRecording()
      setRec(r)
      setStatus('recording')
    } catch {
      setErr("Couldn't access the mic. Check your browser permissions.")
    }
  }

  async function finish() {
    if (!rec) return
    setStatus('busy')
    try {
      const { base64, mime } = await rec.stop()
      setRec(null)
      await onAudio(base64, mime)
    } catch (e) {
      setErr(String(e instanceof Error ? e.message : e))
    } finally {
      setStatus('idle')
    }
  }

  const recording = status === 'recording'
  const busy = status === 'busy'

  return (
    <div className="flex flex-col items-center gap-2">
      <button
        type="button"
        disabled={disabled || busy}
        onClick={recording ? finish : begin}
        className={`relative grid h-20 w-20 place-items-center rounded-full text-white shadow-lg transition active:scale-95 disabled:opacity-40 ${
          recording ? 'recording-ring bg-terracotta-dark' : 'bg-terracotta'
        }`}
        aria-label={recording ? 'Detener y enviar' : 'Hablar'}
      >
        {busy ? (
          <span className="h-6 w-6 animate-spin rounded-full border-2 border-white/40 border-t-white" />
        ) : recording ? (
          <span className="h-6 w-6 rounded bg-white" />
        ) : (
          <MicIcon />
        )}
      </button>
      <span className="text-xs font-medium text-clay">
        {busy ? busyLabel : recording ? 'Tap to send' : 'Tap to speak · reply in Spanish'}
      </span>
      {err && <span className="text-xs text-terracotta-dark">{err}</span>}
    </div>
  )
}

function MicIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
      <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
      <line x1="12" y1="19" x2="12" y2="23" />
    </svg>
  )
}
