// Thin Anthropic Messages API helper for Deno edge functions.
// Keeps the API key server-side; the client never sees it.

const API_URL = 'https://api.anthropic.com/v1/messages'
const VERSION = '2023-06-01'

export const MODELS = {
  haiku: 'claude-haiku-4-5-20251001', // fast, high-volume live turns
  sonnet: 'claude-sonnet-4-6', // nuanced grading / feedback
}

export interface AnthropicMessage {
  role: 'user' | 'assistant'
  content: unknown
}

interface CallOpts {
  model: string
  system?: unknown // string or content blocks (for prompt caching)
  messages: AnthropicMessage[]
  max_tokens?: number
  temperature?: number
  tools?: unknown[]
  tool_choice?: unknown
}

export async function anthropic(opts: CallOpts) {
  const key = Deno.env.get('ANTHROPIC_API_KEY')
  if (!key) throw new Error('ANTHROPIC_API_KEY not set on the server')

  const res = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'x-api-key': key,
      'anthropic-version': VERSION,
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      model: opts.model,
      max_tokens: opts.max_tokens ?? 1024,
      temperature: opts.temperature ?? 0.7,
      system: opts.system,
      messages: opts.messages,
      tools: opts.tools,
      tool_choice: opts.tool_choice,
    }),
  })

  if (!res.ok) {
    const detail = await res.text()
    throw new Error(`Anthropic ${res.status}: ${detail}`)
  }
  return await res.json()
}

/** Pull the first text block out of a Messages response. */
export function firstText(resp: { content?: Array<{ type: string; text?: string }> }): string {
  const block = resp.content?.find((b) => b.type === 'text')
  return block?.text ?? ''
}

/** Pull a forced tool_use input out of a Messages response. */
export function toolInput<T>(resp: { content?: Array<{ type: string; input?: unknown }> }): T | null {
  const block = resp.content?.find((b) => b.type === 'tool_use')
  return (block?.input as T) ?? null
}
