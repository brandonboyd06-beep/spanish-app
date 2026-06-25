import { corsHeaders, json, preflight } from '../_shared/cors.ts'
import { anthropic, MODELS, toolInput } from '../_shared/anthropic.ts'

interface PlacementBody {
  history: { role: 'user' | 'assistant'; content: string }[]
  userText: string // "[START_PLACEMENT]" on the first call
  goal?: string
}

const ASSESS_TOOL = {
  name: 'assess',
  description: 'Conduct one turn of a friendly Spanish placement chat and report the current level estimate.',
  input_schema: {
    type: 'object',
    properties: {
      spoken: {
        type: 'string',
        description: 'What you say next, in warm Mexican Spanish: a greeting/question to probe their level, OR (if done) a short friendly closing line.',
      },
      spoken_en: { type: 'string', description: 'Faithful English translation of "spoken".' },
      hint_en: {
        type: 'string',
        description: 'Optional short English coaching for the learner (e.g. "Just answer in a few words of Spanish — it''s okay to make mistakes!"). Empty string if none.',
      },
      done: { type: 'boolean', description: 'True once you have enough evidence to place the learner.' },
      level: {
        type: 'string',
        enum: ['A0', 'A1', 'A2', 'B1', 'B2', 'C1'],
        description: 'Best CEFR estimate so far (final when done).',
      },
      confidence: { type: 'number', description: '0–1 confidence in the level estimate.' },
      summary_en: {
        type: 'string',
        description: 'When done: 1–2 warm English sentences explaining their level and what they''ll start with. Empty until done.',
      },
    },
    required: ['spoken', 'spoken_en', 'hint_en', 'done', 'level', 'confidence', 'summary_en'],
  },
}

function systemPrompt(learnerTurns: number, goal?: string): string {
  return `You are Profe Lucía, a warm, encouraging Mexican Spanish tutor running a SHORT, low-pressure placement chat to estimate a new learner's level. If you introduce yourself, your name is Lucía. The learner's goal is: ${goal ?? 'general'}.

YOUR JOB: figure out their CEFR level through a friendly conversation, NOT a test.

HOW TO RUN IT:
- Speak in natural Mexican Spanish, but keep early turns very simple and slow. Your spoken_en always gives the English translation so a nervous beginner can follow.
- Start gentle: greet them and ask their name / a basic question.
- ADAPT each turn based on how they did:
  - If they handle a level easily, push harder next (present → past events → opinions → hypotheticals).
  - If they struggle or go silent, ease back down and reassure them in hint_en.
- Use hint_en to keep them comfortable ("A few words is perfect", "It''s okay if you don''t understand — just try").
- Keep each spoken turn to ONE short question.

PLACEMENT RUBRIC:
- A0: almost no Spanish; can''t form a basic reply.
- A1: isolated words / memorized phrases; basic greetings.
- A2: simple sentences; present tense and a little past; everyday topics.
- B1: connected sentences; past/future; can give simple opinions and reasons.
- B2: fluent and flexible on many topics; complex sentences.
- C1+: highly fluent and nuanced.

FINISHING:
- Place them within about 4–5 of the learner''s responses. So far they have answered ${learnerTurns} time(s).
- When you have enough signal (or you''ve reached ~5 of their responses), set done=true, give your final level, and a warm summary_en.
- NEVER make them feel bad. Be kind and motivating.

Always call the assess tool.`
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return preflight()
  try {
    const b = (await req.json()) as PlacementBody
    const learnerTurns = b.history.filter((m) => m.role === 'user').length + (b.userText === '[START_PLACEMENT]' ? 0 : 1)

    const messages = [
      ...b.history.map((m) => ({ role: m.role, content: m.content })),
      { role: 'user' as const, content: b.userText },
    ]
    // Hard stop so a chatty model can't run forever.
    if (learnerTurns >= 6) {
      messages.push({
        role: 'user' as const,
        content: '[You now have enough information. Set done=true and give your final placement.]',
      })
    }

    const resp = await anthropic({
      model: MODELS.sonnet,
      system: [{ type: 'text', text: systemPrompt(learnerTurns, b.goal), cache_control: { type: 'ephemeral' } }],
      messages,
      max_tokens: 500,
      temperature: 0.5,
      tools: [ASSESS_TOOL],
      tool_choice: { type: 'tool', name: 'assess' },
    })

    const assess = toolInput(resp)
    if (!assess) return json({ error: 'No assessment returned' }, 502)
    return json({ assess })
  } catch (e) {
    return json({ error: String(e instanceof Error ? e.message : e) }, 500)
  }
})

void corsHeaders
