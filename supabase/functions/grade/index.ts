import { corsHeaders, json, preflight } from '../_shared/cors.ts'
import { anthropic, MODELS, toolInput } from '../_shared/anthropic.ts'

interface GradeBody {
  scenario: { title: string; description: string }
  targetChunks: { text: string; gloss_en: string }[]
  level: string
  npcLine: string // what the NPC just said (context for the learner's reply)
  userText: string // the learner's utterance to grade
}

const GRADE_TOOL = {
  name: 'submit_grade',
  description: 'Return structured, encouraging corrective feedback on the learner\'s Spanish utterance.',
  input_schema: {
    type: 'object',
    properties: {
      comprehensible: {
        type: 'boolean',
        description: 'Would a Mexican native understand what the learner meant?',
      },
      register_fit: {
        type: 'string',
        enum: ['too_formal', 'good', 'too_casual'],
        description: 'Did the formality match the situation?',
      },
      errors: {
        type: 'array',
        description: 'Only the 1–3 MOST important errors. Ignore minor accent marks. Empty if the utterance was fine.',
        items: {
          type: 'object',
          properties: {
            original: { type: 'string' },
            correction: { type: 'string' },
            type: { type: 'string', enum: ['grammar', 'vocab', 'register', 'pronunciation', 'other'] },
            note_en: { type: 'string', description: 'Short, kind explanation in English.' },
          },
          required: ['original', 'correction', 'type', 'note_en'],
        },
      },
      recast: {
        type: 'string',
        description: 'The most natural way a Mexican would say what the learner was trying to say. Empty string if their version was already natural.',
      },
      chunks_used: {
        type: 'array',
        items: { type: 'string' },
        description: 'Which of the target chunk texts the learner actually used (verbatim or close).',
      },
      score: {
        type: 'integer',
        description: 'Communicative success 0–100. Reward getting the message across, not perfection.',
      },
      encouragement_en: {
        type: 'string',
        description: 'One warm, specific sentence of encouragement in English.',
      },
    },
    required: ['comprehensible', 'register_fit', 'errors', 'recast', 'chunks_used', 'score', 'encouragement_en'],
  },
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return preflight()
  try {
    const b = (await req.json()) as GradeBody

    const chunkList = b.targetChunks.map((c) => `"${c.text}" (${c.gloss_en})`).join(', ')

    const system = [
      {
        type: 'text',
        text: `You are an expert, warm Mexican Spanish tutor. You grade a learner's spoken reply in a role-play.

Principles:
- Prioritize COMMUNICATION over perfection. If a native would understand them, comprehensible = true and score generously.
- Favor recasts (modeling the natural form) over nitpicking. Surface AT MOST the 3 most useful corrections.
- Do NOT flag missing/extra accent marks or trivial typos — this came from speech-to-text.
- Judge register against authentic Mexican usage (central register).
- Always be encouraging; adult learners have a high affective filter.

Target chunks for this scene: ${chunkList}
Always call submit_grade.`,
        cache_control: { type: 'ephemeral' },
      },
    ]

    const userMsg = `SCENE: ${b.scenario.title} — ${b.scenario.description}
Learner level: ${b.level}
The other person just said: "${b.npcLine}"
The learner replied: "${b.userText}"

Grade the learner's reply.`

    const resp = await anthropic({
      model: MODELS.sonnet,
      system,
      messages: [{ role: 'user', content: userMsg }],
      max_tokens: 700,
      temperature: 0.3,
      tools: [GRADE_TOOL],
      tool_choice: { type: 'tool', name: 'submit_grade' },
    })

    const grade = toolInput(resp)
    if (!grade) return json({ error: 'No grade returned' }, 502)
    return json({ grade })
  } catch (e) {
    return json({ error: String(e instanceof Error ? e.message : e) }, 500)
  }
})

void corsHeaders
