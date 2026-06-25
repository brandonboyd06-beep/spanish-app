import { corsHeaders, json, preflight } from '../_shared/cors.ts'
import { anthropic, MODELS, toolInput } from '../_shared/anthropic.ts'

interface ListenBody {
  level: string
  goal?: string
  topic: string
}

const GEN_TOOL = {
  name: 'generate_listening',
  description: 'Create a comprehensible-input listening passage in Mexican Spanish with translation, glossary, and gist questions.',
  input_schema: {
    type: 'object',
    properties: {
      title: { type: 'string', description: 'Short, catchy Spanish title.' },
      title_en: { type: 'string', description: 'English translation of the title.' },
      text: {
        type: 'string',
        description: 'The passage in natural Mexican Spanish — a slice-of-life monologue or mini-story. Level-appropriate (see rules), one or two short paragraphs.',
      },
      text_en: { type: 'string', description: 'Faithful, natural English translation of the passage.' },
      glossary: {
        type: 'array',
        description: '4–6 useful words or phrases from the text, glossed.',
        items: {
          type: 'object',
          properties: {
            term: { type: 'string', description: 'The Spanish word/phrase exactly as it appears.' },
            en: { type: 'string', description: 'Short English gloss.' },
          },
          required: ['term', 'en'],
        },
      },
      questions: {
        type: 'array',
        description: 'Exactly 3 gist-level comprehension questions in English.',
        items: {
          type: 'object',
          properties: {
            q: { type: 'string', description: 'The question, in English.' },
            choices: { type: 'array', items: { type: 'string' }, description: 'Exactly 3 English answer choices.' },
            answer: { type: 'integer', description: '0-based index of the correct choice.' },
          },
          required: ['q', 'choices', 'answer'],
        },
      },
    },
    required: ['title', 'title_en', 'text', 'text_en', 'glossary', 'questions'],
  },
}

function system(b: ListenBody): string {
  return `You create COMPREHENSIBLE-INPUT listening passages for a learner of Mexican Spanish.

Learner level: ${b.level}. Their goal/interest: ${b.goal ?? 'general'}. Topic for this passage: ${b.topic}.

Write a short, engaging passage in natural, authentic Mexican Spanish (central/chilango register) that is MOSTLY understandable at the learner's level but stretches slightly beyond it (Krashen's i+1). It should sound like a real person talking or a small slice-of-life story — warm, concrete, culturally Mexican where natural.

Length & difficulty by level:
- A0/A1: very short, 5–7 simple sentences, present tense, high-frequency concrete words.
- A2: a short paragraph; present plus a little past tense; everyday vocabulary.
- B1: a connected paragraph using past/future and a simple opinion or two; some discourse markers.
- B2: richer and more idiomatic; natural connectors, some slang, a bit longer.

Avoid rare/literary vocabulary. Do not explain or translate inside the passage. Keep it positive and low-anxiety.

Then give a faithful English translation, a glossary of 4–6 useful items from the text, and exactly 3 gist-level comprehension questions in English (3 choices each, with the correct index). Always call generate_listening.`
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return preflight()
  try {
    const b = (await req.json()) as ListenBody
    const resp = await anthropic({
      model: MODELS.sonnet,
      system: [{ type: 'text', text: system(b), cache_control: { type: 'ephemeral' } }],
      messages: [{ role: 'user', content: `Create a ${b.level} listening passage about: ${b.topic}.` }],
      max_tokens: 1400,
      temperature: 0.8,
      tools: [GEN_TOOL],
      tool_choice: { type: 'tool', name: 'generate_listening' },
    })
    const out = toolInput(resp)
    if (!out) return json({ error: 'No passage generated' }, 502)
    return json({ passage: out })
  } catch (e) {
    return json({ error: String(e instanceof Error ? e.message : e) }, 500)
  }
})

void corsHeaders
