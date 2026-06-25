// Mic recording (MediaRecorder) + playback of base64 mp3 from the tts function.

export interface Recorder {
  stop: () => Promise<{ base64: string; mime: string }>
  cancel: () => void
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onloadend = () => {
      const result = reader.result as string
      resolve(result.split(',')[1] ?? '') // strip data: prefix
    }
    reader.onerror = reject
    reader.readAsDataURL(blob)
  })
}

const pickMime = () => {
  const opts = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg']
  for (const m of opts) if (MediaRecorder.isTypeSupported?.(m)) return m
  return ''
}

export async function startRecording(): Promise<Recorder> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
  const mime = pickMime()
  const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined)
  const chunks: Blob[] = []
  rec.ondataavailable = (e) => e.data.size > 0 && chunks.push(e.data)
  rec.start()

  const cleanup = () => stream.getTracks().forEach((t) => t.stop())

  return {
    stop: () =>
      new Promise((resolve) => {
        rec.onstop = async () => {
          const type = rec.mimeType || mime || 'audio/webm'
          const blob = new Blob(chunks, { type })
          cleanup()
          resolve({ base64: await blobToBase64(blob), mime: type })
        }
        rec.stop()
      }),
    cancel: () => {
      try {
        rec.stop()
      } catch {
        /* noop */
      }
      cleanup()
    },
  }
}

let current: HTMLAudioElement | null = null

/** Play a base64 mp3 (returned by the tts edge function). Resolves when finished. */
export function playBase64(base64: string, mime = 'audio/mpeg'): Promise<void> {
  return new Promise((resolve) => {
    if (current) {
      current.pause()
      current = null
    }
    const audio = new Audio(`data:${mime};base64,${base64}`)
    current = audio
    audio.onended = () => resolve()
    audio.onerror = () => resolve()
    audio.play().catch(() => resolve())
  })
}
