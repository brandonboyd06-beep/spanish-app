import { corsHeaders, json, preflight } from '../_shared/cors.ts'
import { anthropic, MODELS, toolInput } from '../_shared/anthropic.ts'

interface ChatBody {
  scenario: {
    title: string
    description: string
    persona: { name: string; role: string; personality?: string }
    success_criteria?: string
  }
  targetChunks: { text: string; gloss_en: string }[]
  level: string
  history: { role: 'user' | 'assistant'; content: string }[]
  userText: string
  native?: boolean
}

function buildSystem(b: ChatBody): string {
  const chunkList = b.targetChunks
    .map((c) => `- "${c.text}" (${c.gloss_en})`)
    .join('\n')
  return `You are ${b.scenario.persona.name}, a ${b.scenario.persona.role} in Mexico. ${b.scenario.persona.personality ?? ''}

You are role-playing a real-life scene so a learner can PRACTICE SPEAKING Mexican Spanish.

SCENE: ${b.scenario.title} — ${b.scenario.description}
GOAL the learner is trying to accomplish: ${b.scenario.success_criteria ?? 'have a natural exchange'}

TARGET CHUNKS the learner is practicing (weave these into your speech naturally so they hear them in context, but do NOT lecture about them):
${chunkList}

HOW TO SPEAK:
- Speak ONLY in natural, authentic Mexican Spanish (central / chilango register). Use real Mexican vocabulary, diminutives, and discourse markers where a real person would.
${
  b.native
    ? `- NATIVE-SPEED MODE: speak the way you really would with a Mexican friend — natural pace, casual slang (güey, neta, ¿qué onda?, órale), connected/reduced speech (pa', 'ta, -ao), and contractions. Do NOT slow down or simplify. Two short sentences is fine.`
    : `- The learner is roughly level ${b.level}. Keep your turns SHORT (1–2 sentences), clear, and at a manageable pace. Do not dump information.`
}
- Stay 100% in character. Never break the fourth wall, never explain grammar, never give a "lesson."
- Push the conversation forward: ask a question or react so the learner has to respond and produce language.
- If the learner clearly doesn't understand or asks "¿cómo?/¿mande?", rephrase more simply — never in English.
- When the learner has accomplished the goal, wrap up warmly and naturally (a goodbye, a "que le vaya bien", etc.).
- NEVER correct the learner's Spanish mid-scene. Corrections are handled separately. Just respond as a real person would.

Always call the "say" tool. Put your spoken line in "line", a faithful English translation in "translation_en", and the register of your line in "register". ${
  b.native
    ? 'You ARE in native mode: also fill "decoded" (your exact line rewritten in clean, fully-spelled standard Spanish, expanding every reduction and neutralizing slang) and "notes" (every slang/reduced form you used, mapped to plain Spanish/English).'
    : 'Normal mode: leave "decoded" as an empty string and "notes" as an empty array.'
}`
}

const SAY_TOOL = {
  name: 'say',
  description: 'Speak your next line as the character, with an English translation and (in native mode) a decode.',
  input_schema: {
    type: 'object',
    properties: {
      line: { type: 'string', description: 'Your spoken line in natural Mexican Spanish. No quotes, no stage directions.' },
      translation_en: { type: 'string', description: 'A faithful, natural English translation of that exact line.' },
      register: {
        type: 'string',
        enum: ['formal', 'neutral', 'casual', 'vulgar'],
        description: 'The register of THIS line.',
      },
      decoded: {
        type: 'string',
        description:
          'NATIVE MODE ONLY: the same line rewritten in clean, fully-spelled standard Spanish — expand every reduction (pa’→para, ’ta→está, -ao→-ado, ña→nada) and swap slang for a neutral equivalent. Empty string in normal mode.',
      },
      notes: {
        type: 'array',
        description: 'NATIVE MODE ONLY: every slang word or reduced/contracted form you used, mapped to plain Spanish/English. Empty array in normal mode.',
        items: {
          type: 'object',
          properties: {
            term: { type: 'string', description: 'The slang/reduced form exactly as you said it, e.g. "’ta" or "güey".' },
            plain: { type: 'string', description: 'What it maps to, e.g. "está" or "dude (casual address)".' },
          },
          required: ['term', 'plain'],
        },
      },
    },
    required: ['line', 'translation_en', 'register', 'decoded', 'notes'],
  },
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return preflight()
  try {
    const b = (await req.json()) as ChatBody

    const system = [
      {
        type: 'text',
        text: buildSystem(b),
        cache_control: { type: 'ephemeral' }, // cache the stable scene context
      },
    ]

    const messages = [
      ...b.history.map((m) => ({ role: m.role, content: m.content })),
      { role: 'user' as const, content: b.userText },
    ]

    const resp = await anthropic({
      model: MODELS.haiku,
      system,
      messages,
      max_tokens: 400,
      temperature: 0.8,
      tools: [SAY_TOOL],
      tool_choice: { type: 'tool', name: 'say' },
    })

    const out = toolInput<{
      line: string
      translation_en: string
      register?: string
      decoded?: string
      notes?: { term: string; plain: string }[]
    }>(resp)
    return json({
      reply: (out?.line ?? '').trim(),
      reply_en: (out?.translation_en ?? '').trim(),
      register: out?.register ?? 'neutral',
      decoded: (out?.decoded ?? '').trim(),
      notes: out?.notes ?? [],
    })
  } catch (e) {
    return json({ error: String(e instanceof Error ? e.message : e) }, 500)
  }
})

void corsHeaders
