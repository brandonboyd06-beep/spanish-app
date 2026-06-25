import { corsHeaders, json, preflight } from '../_shared/cors.ts'

// Audio -> Spanish transcript via ElevenLabs Scribe.
// Client sends base64-encoded audio (from MediaRecorder).

interface SttBody {
  audio: string // base64
  mime?: string // e.g. audio/webm
}

function fromBase64(b64: string): Uint8Array {
  const binary = atob(b64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return bytes
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return preflight()
  try {
    const { audio, mime } = (await req.json()) as SttBody
    if (!audio) return json({ error: 'audio required' }, 400)

    const key = Deno.env.get('ELEVENLABS_API_KEY')
    if (!key) return json({ error: 'ELEVENLABS_API_KEY not set' }, 500)

    const bytes = fromBase64(audio)
    const form = new FormData()
    form.append('model_id', 'scribe_v1')
    form.append('language_code', 'spa')
    form.append('file', new Blob([bytes], { type: mime || 'audio/webm' }), 'speech.webm')

    const res = await fetch('https://api.elevenlabs.io/v1/speech-to-text', {
      method: 'POST',
      headers: { 'xi-api-key': key },
      body: form,
    })

    if (!res.ok) {
      return json({ error: `ElevenLabs STT ${res.status}: ${await res.text()}` }, 502)
    }

    const data = await res.json()
    return json({ text: (data.text ?? '').trim() })
  } catch (e) {
    return json({ error: String(e instanceof Error ? e.message : e) }, 500)
  }
})

void corsHeaders
