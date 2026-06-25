# Órale — Mexican Spanish, by speaking

An evidence-based Spanish app built around the science in the research blueprint: a daily
**Learn → Practice → Apply** speaking loop with an AI tutor, FSRS spaced repetition as the
memory layer, and a hard focus on **authentic Mexican Spanish** (chunks, slang, register).

Claude is text-only, so voice is chained: **ElevenLabs Scribe (STT) → Claude → ElevenLabs TTS**.
All API keys stay server-side in Supabase Edge Functions — the browser never sees them.

## Stack

- **Frontend**: Vite + React + TypeScript + Tailwind v4 (mobile-first PWA), React Router, Zustand
- **Backend**: Supabase (Postgres + Auth + Edge Functions), schema `spanish_app`
- **AI**: Claude Haiku 4.5 (live conversation turns), Claude Sonnet 4.6 (JSON grading)
- **Voice**: ElevenLabs `eleven_flash_v2_5` TTS + `scribe_v1` STT
- **SRS**: `ts-fsrs` (FSRS), 90% target retrievability

## The loop

1. **Home** — streak, due-review count, list of functional scenarios.
2. **Learn** (`/learn/:slug`) — meet the scene's target *chunks* with audio + register tags; they're seeded into SRS.
3. **Apply** (`/apply/:slug`) — unscripted voice conversation with an in-character Mexican NPC.
   Each of your turns is graded in parallel (recast, top errors, register fit, score) without breaking the scene.
4. **Review** (`/review`) — FSRS flashcards (English → recall the Mexican phrase, hear it, self-rate).

## Architecture map

```
src/
  lib/supabase.ts   Supabase client (schema: spanish_app) + edge-function caller
  lib/api.ts        auth/profile, content queries, chat/grade/stt/tts calls (+ TTS cache)
  lib/srs.ts        FSRS <-> DB: due chunks, seed, submit review
  lib/fsrs.ts       ts-fsrs wrapper (row <-> Card mapping)
  lib/audio.ts      MediaRecorder + base64 mp3 playback
  store.ts          Zustand app state (profile, dueCount)
  screens/          Onboarding, Home, Learn, Apply, Review
supabase/functions/
  chat/             Claude Haiku — NPC reply in Mexican register (prompt-cached scene)
  grade/            Claude Sonnet — structured corrective feedback (forced tool schema)
  tts/              ElevenLabs TTS  -> base64 mp3
  stt/              ElevenLabs Scribe -> Spanish transcript
```

Database lives in an isolated `spanish_app` schema (RLS on all user tables) inside the
"Claude Improvement Plan" Supabase project. The schema is exposed to PostgREST alongside
`public` so the client can use it directly under RLS.

## One-time setup (project owner)

The code is deployed; these two steps make it run end-to-end.

### 1. Enable anonymous sign-in
Dashboard → **Authentication → Providers → Anonymous → Enable**.
(Low-friction onboarding; a user can link email later.)

### 2. Set Edge Function secrets
Via the Supabase CLI (or Dashboard → Edge Functions → Secrets):

```bash
supabase secrets set ANTHROPIC_API_KEY=sk-ant-...      --project-ref mymunodjaxymhbnhjwjx
supabase secrets set ELEVENLABS_API_KEY=...            --project-ref mymunodjaxymhbnhjwjx
supabase secrets set ELEVENLABS_VOICE_ID=<es-MX voice> --project-ref mymunodjaxymhbnhjwjx
```

Pick a Mexican-Spanish-capable voice in the ElevenLabs voice library and use its Voice ID.

## Run locally

```bash
npm install
npm run dev      # http://localhost:5173
```

`.env.local` already holds the Supabase URL + publishable key (RLS-safe to ship).

## Deploy notes

- Functions are deployed with `verify_jwt: true` — the client invokes them with the user's JWT.
- To redeploy a function after editing `supabase/functions/<name>/index.ts`, use the Supabase CLI
  (`supabase functions deploy <name>`) or the MCP `deploy_edge_function`.

## Roadmap (per the blueprint)

- **Stage 2**: Azure Pronunciation Assessment + shadowing; "Native Speaker Mode" (colloquial
  re-renders, register meter, connected-speech decode views); diminutive & discourse-marker modules.
- **Stage 3**: adaptive (Birdbrain-style) difficulty, comprehensible-input listening library,
  leagues/social, dedicated Supabase project + paid keys, Capacitor wrap for app stores.
