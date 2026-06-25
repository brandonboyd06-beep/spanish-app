import { corsHeaders, json, preflight } from '../_shared/cors.ts'

// Text -> natural Mexican Spanish audio via ElevenLabs.
// Returns base64 mp3 so the client can play it with a single round-trip.

interface TtsBody {
  text: string
  voiceId?: string // optional per-character override
}

function toBase64(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf)
  let binary = ''
  const chunk = 0x8000
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk))
  }
  return btoa(binary)
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return preflight()
  try {
    const { text, voiceId } = (await req.json()) as TtsBody
    if (!text?.trim()) return json({ error: 'text required' }, 400)

    const key = Deno.env.get('ELEVENLABS_API_KEY')
    const voice = voiceId || Deno.env.get('ELEVENLABS_VOICE_ID')
    if (!key) return json({ error: 'ELEVENLABS_API_KEY not set' }, 500)
    if (!voice) return json({ error: 'ELEVENLABS_VOICE_ID not set' }, 500)

    const res = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${voice}?output_format=mp3_44100_128`,
      {
        method: 'POST',
        headers: { 'xi-api-key': key, 'content-type': 'application/json' },
        body: JSON.stringify({
          text,
          model_id: 'eleven_flash_v2_5', // low-latency, multilingual (incl. Spanish)
          language_code: 'es',
          voice_settings: { stability: 0.5, similarity_boost: 0.8, style: 0.3 },
        }),
      },
    )

    if (!res.ok) {
      return json({ error: `ElevenLabs ${res.status}: ${await res.text()}` }, 502)
    }

    const audio = toBase64(await res.arrayBuffer())
    return json({ audio, mime: 'audio/mpeg' })
  } catch (e) {
    return json({ error: String(e instanceof Error ? e.message : e) }, 500)
  }
})

void corsHeaders
