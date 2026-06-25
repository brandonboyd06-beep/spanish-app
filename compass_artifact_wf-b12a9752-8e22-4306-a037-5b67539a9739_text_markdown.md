# Building a Better Spanish-Speaking App: An Evidence-Based Blueprint for Mexican Spanish

## TL;DR
- **The single biggest reason apps like Duolingo fail to produce conversational speakers is that they optimize for engagement and receptive recognition, not for pushed spoken output under time pressure** — so build the app around a daily AI speaking loop (input → chunk drilling → unscripted conversation with corrective feedback), with spaced repetition and gamification as support systems, not the main event.
- **The science is clear and convergent**: comprehensible input builds the mental "database," but skill-acquisition theory (DeKeyser) shows fluency only comes from repeated *production practice* that proceduralizes and then automatizes knowledge; teach high-frequency **lexical chunks** rather than isolated words, and drill speaking, not translation.
- **Your stack is well-suited**: Claude (text API) for dialogue generation, response grading via structured JSON outputs, and corrective feedback; ElevenLabs or Azure for Mexican-Spanish TTS/STT; Azure Pronunciation Assessment for phoneme-level scoring; Supabase Postgres for an FSRS-based SRS schema. Differentiate hard on authentic, slang-aware **Mexican** Spanish (güey, neta, ¿qué onda?, ahorita, connected-speech reductions) that no major app teaches well.

---

## Key Findings

1. **Duolingo's own data caps it at ~A2 ("conversational," not fluent).** A Duolingo-funded study (Lee, Jang et al., *CALICO Journal*, cj.26704) of 245 learners found that those completing the A2 "Basic" content scored "Intermediate High in reading and Intermediate Mid in listening" on the ACTFL scale — strong for the level, but measured in *reading and listening*, not speaking, and one sublevel above the expected Intermediate Mid outcome. Duolingo deliberately uses the word "conversational" rather than "fluent." Its gamified path, streaks, and Birdbrain personalization are world-class at retention but optimize the wrong outcome for your goal.

2. **Output is the missing ingredient.** Krashen's comprehensible-input hypothesis (i+1) remains foundational but is widely critiqued as incomplete; Swain's output hypothesis and Long's interaction hypothesis show that *producing* language — and negotiating meaning when communication breaks down — is what drives acquisition. The newest AI apps are built entirely on this insight: **Speak** raised a $78M Series C in December 2024 (led by Accel, with OpenAI Startup Fund, Khosla Ventures, and Y Combinator), reaching a $1B valuation and $162M in total funding.

3. **Chunks beat words.** Formulaic sequences/collocations are processed faster by both native and L2 speakers, and explicit chunk instruction measurably improves speaking fluency. Teaching "¿Qué onda?" or "¿Me pasas...?" as whole units is more useful than teaching the component words.

4. **FSRS is the SRS algorithm to use** — it needs 20-30% fewer reviews than the older SM-2 for the same retention (per the open-spaced-repetition benchmark on 700M+ Anki reviews; one analysis found FSRS-5 achieved a log-loss of ~0.29 vs SM-2's ~0.35), is open-source, and has a clean implementation path. But SRS alone never produces speaking ability; it's a memory tool, not a fluency tool.

5. **Claude's API is text-only** — there is no native speech-to-speech (no OpenAI-Realtime equivalent). You must pair Claude with separate STT and TTS. Claude's structured-output JSON mode and prompt caching make it excellent and cheap for dialogue generation and reliable grading.

6. **The Mexican-Spanish content gap is your real moat.** Real spoken Mexican Spanish differs sharply from textbook Spanish in vocabulary (slang), connected-speech reductions (para→pa, está→ta, -ado→-ao), diminutives, discourse markers, and register. No mainstream app teaches this systematically.

---

## Details

### AREA 1 — The Most Effective Way to Learn a Language (SLA evidence)

**Comprehensible Input (Krashen) — foundational but incomplete.** Krashen's Input Hypothesis holds that we acquire language by understanding input slightly beyond our current level ("i+1"), with a low "affective filter" (low anxiety) aiding acquisition. This reshaped teaching toward meaning-focused exposure. But it has been called "one of the most controversial theoretical perspectives in SLA," criticized as vague and untestable (no precise definition of "comprehensible" or of "i+1"), and a 2025 *Frontiers in Psychology* neuro-ecological critique argues language learning is an *active, embodied* process engaging feedback and interaction, not passive absorption. **Takeaway for the app:** input is necessary but not sufficient — abundant comprehensible listening/reading should feed a system that also forces output.

**Output Hypothesis (Swain) & Interaction Hypothesis (Long).** Swain (1985) argued production forces "syntactic processing" and does three things input cannot: it makes learners *notice gaps* in their knowledge, lets them *test hypotheses* about the language, and prompts *metalinguistic reflection*. Long's Interaction Hypothesis adds that *negotiation of meaning* during communication breakdowns (clarification requests, reformulation) drives acquisition. Nobuyoshi & Ellis showed that *pushing* learners to reformulate produced lasting accuracy gains. **This is the core scientific case for an AI conversation partner that pushes the learner and corrects them.**

**Skill Acquisition Theory (DeKeyser) — the engine of fluency.** This is the most important framework for your app. Learning proceeds through three stages: **declarative** ("knowing that" — rules and facts), **procedural** ("knowing how"), and **automatized** (fast, effortless, error-free). Declarative knowledge becomes proceduralized through *practice that resembles real communication*, then automatized through extensive practice (the "power law of practice"). Critically, the theory predicts **skill-specificity**: practicing comprehension builds comprehension; practicing production builds production — they don't transfer well. Li & DeKeyser (2017) confirmed this for Chinese tone learning. **Implication: if you want speaking ability, you must practice speaking — drilling vocabulary or doing translation exercises (Duolingo's core) will not automatize speech.**

**Spaced repetition (SRS).** The spacing effect is one of psychology's most robust findings (Cepeda et al. 2008: spacing improves retention dramatically per unit study time). Modern algorithm: **FSRS (Free Spaced Repetition Scheduler)**, open-source (Jarrett Ye / open-spaced-repetition), now Anki's default since v23.10 (Nov 2023). It models memory with three variables — **Difficulty, Stability, Retrievability** — and fits to the learner's own history, needing 20-30% fewer reviews than SM-2 for the same retention; FSRS-6 has 21 parameters trained on ~700M reviews. Duolingo's own contribution is **Half-Life Regression (HLR)**, which cut prediction error nearly in half vs. the Leitner system and boosted retention. **Limitation: SRS optimizes recognition/recall of items, not the automatization of production. Use it for vocabulary/chunk retention, never as the primary fluency mechanism.**

**High-frequency vocabulary & lexical chunks.** A small core of words covers most speech (the most frequent ~500 words cover roughly half of running text; ~1,000-2,000 words cover the bulk of everyday conversation). More importantly, **formulaic language** (collocations, chunks, lexical bundles) is stored and retrieved holistically, processed faster than novel constructions by both natives and learners (Conklin & Schmitt 2008), and explicitly teaching chunks improves speaking fluency in controlled studies. Some 84 collocations are frequent enough to rank among the top 1,000 "words." **Build the curriculum around high-frequency chunks, not single-word flashcards.**

**Speaking, shadowing, and pronunciation.** A 2025 systematic review of 44 studies found **shadowing** (real-time imitation of native audio) improves comprehensibility, intelligibility, accentedness, fluency, and prosody (rhythm, intonation), though effects on individual segmental sounds were inconclusive; learners also find it enjoyable. Lee, Jang & Plonsky (2015), *Applied Linguistics* 36(3):345–366, a meta-analysis of 86 reports, found "a generally large effect for [pronunciation instruction] (d = 0.89 and 0.80 for N-weighted within- and between-group contrasts, respectively)," with larger effects for treatments providing feedback. **Include shadowing and explicit prosody work.**

**Why apps fail at conversation.** The transfer problem: app proficiency (tapping word tiles, multiple choice) doesn't transfer to real-time speech production. The "intermediate plateau" sets in when learners have receptive knowledge but can't access it under the time pressure of conversation. Real conversation requires automatized retrieval, prosody, pragmatic competence, and the ability to handle unpredictable input — none of which translation drills build.

**Adults vs. children.** Adults benefit *more* from explicit instruction and rule-learning (declarative shortcuts children don't use), and DeKeyser notes proceduralization "works in some conditions, with some structures and typically with adult learners." Adults can leverage explicit grammar but must still proceduralize through communicative practice. They also face a higher affective filter (self-consciousness) — an AI partner that never judges is a genuine advantage.

**Recent efficacy research (2023-2025).** Kessler, Loewen & Gonulal (2023, *Computer Assisted Language Learning*) found Babbel and Duolingo produced comparable L2 gains. A multi-app analysis found Busuu (community correction) strongest for oral proficiency, Duolingo strong for receptive skills, Babbel weakest (most learners stayed at beginner level). These confirm apps reliably build *receptive* skill to ~A2 but struggle with productive speaking.

### AREA 2 — Translating the Science into an App

**Duolingo teardown.** Strengths: unmatched habit formation (streaks, XP, leagues, a clear "path"), the Birdbrain model personalizing exercise difficulty (1.25B exercises/day across ~50M+ DAUs), and HLR-based spaced review. Weaknesses for your goal: it teaches via translation and recognition, generates decontextualized sentences, offers minimal authentic input or true output, and — by its own admission — "knows that spoken fluency is a promise it can't make." **Duolingo Max** adds GPT-4-powered **Video Call (with "Lily")** and **Roleplay**, but independent reviews report Lily's responses are short and generic, conversations end after 2-3 exchanges, and there is *no pronunciation scoring*. Duolingo Max lists at $168/year ($29.99/month) in the US — one of the most premium plans on the market.

**Competitor approaches (what to steal):**
- **Speak** (OpenAI-backed, $1B valuation, 15M+ downloads, ~$99/yr): conversation-first; "Video Tutor" lessons → drills until automatic → open AI Tutor conversation + scripted "Live Roleplays," powered by OpenAI's Realtime API. The strongest AI-conversation product; its three-step loop (Learn → Practice → Apply) is the model to emulate.
- **Pimsleur**: audio-only graded recall with spaced intervals; excellent for jumpstarting speaking and pronunciation, weak on engagement/visuals.
- **Babbel**: short, varied, conversation-themed lessons with built-in spaced review; strong content, conversation-oriented.
- **Glossika**: sentence-based mass repetition (mining + SRS); good for pattern internalization, monotonous.
- **LingQ**: comprehensible-input reading/listening with click-to-save vocabulary in SRS; best-in-class for input volume, weak on speaking.
- **Busuu**: community correction by native speakers — strongest measured oral-proficiency outcomes.
- **Language Transfer / Michel Thomas**: "thinking method," audio, building sentences from logic — excellent for understanding structure cheaply.
- **Memrise**: native-speaker video clips for authentic input.
- **Tandem / HelloTalk**: real human language exchange — the authentic-interaction benchmark.
- **Newest AI apps (Praktika, Loora, Gliglish, etc.)**: avatar/voice conversation with feedback. What works: low-friction speaking practice, no social anxiety, infinite patience, scenario roleplay. What's gimmicky: 3D avatars, "fluency certificates," and pronunciation "scores" that are really just speech-recognition confidence.

**Gamification without sacrificing learning.** Streaks and XP drive retention (real and valuable), but Duolingo's failure mode is rewarding *activity* (re-doing easy lessons for XP) over *productive difficulty*. Tie rewards to **output milestones** (conversations completed, new chunks used spontaneously, pronunciation-score improvements) rather than raw time or lessons. Keep streaks for habit, but make the "core action" a speaking turn.

**Curriculum/progression design.** Sequence by **communicative function and frequency**, not grammar: (1) survival chunks and high-frequency core (~the first 500-1,000 words as chunks), (2) functional scenarios (greetings, ordering, directions, small talk, transactions), (3) progressively less-scripted conversation, (4) the colloquial/slang layer (Area 3) introduced once standard forms are stable. Use a task-based (TBLT) spine: every unit ends in a real *task* the learner accomplishes by speaking.

**Spaced repetition implementation.** Implement **FSRS** (open-source reference implementations exist in Python/Rust/JS; port the scheduler, store DSR state per item). Schedule reviews by retrievability target (default 90%). Mix new content with due reviews each session (~70/30 review-to-new is a common heuristic; tune empirically). SRS items should include **chunks and whole phrases**, with audio, not just words.

**AI/LLM conversation with Claude.** Concrete architecture:
- **Dialogue generation**: Claude generates scenario dialogue, NPC turns, and contextual examples. Use a strong system prompt fixing the persona, Mexican register, target chunks, and difficulty.
- **Response evaluation & corrective feedback**: Use Claude's **structured JSON outputs** (now generally available, with schema-constrained decoding that guarantees valid, parseable output) to return a grading object (e.g., `{comprehensible: bool, errors: [...], suggested_reformulation: str, chunks_used: [...], encouragement: str}`). Favor *recasts* (modeling the correct form) and selective error focus over correcting everything — over-correction raises the affective filter and kills motivation.
- **Adaptive difficulty**: feed recent performance into the prompt so Claude calibrates vocabulary and speed (an "i+1" controller).
- **Model choice & cost (current Anthropic lineup, mid-2026)**: **Haiku 4.5 at $1/$5**, **Sonnet 4.6 at $3/$15**, and **Opus 4.8 at $5/$25** per million input/output tokens (verify on Anthropic's live pricing page, as versions shift). Use **Haiku 4.5** for high-volume interactive turns — Anthropic's own ElevenLabs voice cookbook uses Haiku for "fast, high-quality responses" — **Sonnet 4.6** for nuanced grading/feedback, and **Opus** only for the hardest reasoning. Exploit **prompt caching**: a fixed system prompt/rubric/lesson context cached costs 0.1x the input price on reads (90% off), paying off after one read (5-min cache, 1.25x write) or two reads (1-hour cache, 2x write). Concretely, cache reads run $0.10/MTok (Haiku), $0.30 (Sonnet), $0.50 (Opus). Use the **Batch API (50% off input and output)** for offline content pre-generation (lessons, example banks), never for live chat.
- **Streaming/latency**: stream via Server-Sent Events (`stream: true`), buffer Claude's output by sentence, and pipe each completed sentence to TTS as it arrives to minimize spoken-reply latency. **Critical constraint: Claude has no native voice** — it is text-only with no Realtime-API equivalent — so you must chain STT in and TTS out.

**Speech recognition / pronunciation assessment.** Options:
- **Azure Pronunciation Assessment** — purpose-built for language learning; returns Accuracy, Fluency, Completeness, and **Prosody** scores down to phoneme level, supports Spanish, charged as standard speech-to-text. This is the best feasible pick for an indie builder who wants real pronunciation feedback (Duolingo Max notably lacks this).
- **Whisper** (OpenAI) — excellent, cheap transcription for understanding *what* the user said, but not designed for scoring pronunciation quality.
- **Google Speech-to-Text** — solid STT, no native pronunciation scoring tier comparable to Azure's.
- **ElevenLabs Scribe v2** — top-tier streaming STT (90+ languages) if you stay in the ElevenLabs ecosystem.
- **Recommendation**: Whisper or ElevenLabs Scribe for transcription in the conversation loop; **Azure Pronunciation Assessment** for the dedicated pronunciation/shadowing feature.

**Text-to-speech (natural Mexican Spanish).**
- **ElevenLabs**: highest naturalness (top ~4.1 MOS), supports Mexican Spanish, low latency (Flash v2.5 ~75ms); subscription-based (~$5/mo Starter 30K chars → $99/mo Pro 500K → $330/mo Scale 2M) and most expensive per character.
- **Azure Neural TTS**: very natural, multiple Mexican Spanish (es-MX) neural voices, ~$12-16/million characters, generous free tier (500K chars/mo).
- **Google Cloud TTS**: ~$16/million characters, 1M free WaveNet chars/mo.
- **Recommendation**: **ElevenLabs** for hero content where naturalness sells the product (and for varied character voices in roleplay); **Azure es-MX** for high-volume generated audio where cost matters. Azure also gives you TTS + STT + pronunciation scoring from one vendor.

**Onboarding, placement, personalization.** Short placement conversation (AI-driven) + a few comprehension/production items to estimate level; set a motivation/goal (travel, family, work) to theme scenarios; default to a forgiving affective environment.

**Data model (Supabase/Postgres) — core tables:**
- `users` (auth, level, goals, streak, settings)
- `vocab_items` / `chunks` (text, audio_url, gloss, register tag, frequency rank, region tag)
- `srs_state` (user_id, item_id, FSRS difficulty/stability, last_review, due_at, reps, lapses)
- `lessons` / `scenarios` (sequence, function, target_chunks)
- `progress` (lesson completions, mastery, output milestones)
- `conversation_history` (turns, transcripts, Claude feedback JSON, pronunciation scores)
- `pronunciation_scores` (item_id, accuracy/fluency/prosody, timestamps)
Use Row Level Security; store audio in Supabase Storage; consider `pgvector` for semantic retrieval of example sentences/chunks.

**Mobile vs web & stack.** Speaking practice is inherently mobile (microphone, on-the-go habit). Your Vite + React + TS + Tailwind + Supabase stack is web-first; ship a responsive PWA first, then wrap with **Capacitor** (or rebuild critical paths in React Native/Expo) for app-store presence and reliable mic/push access. Keep API keys server-side (Supabase Edge Functions) — never call Claude/Azure/ElevenLabs directly from the client.

**Monetization.** Freemium subscription is the proven model: free tier (limited daily AI conversation minutes + SRS) converting to ~$10-15/mo or ~$99/yr premium (unlimited conversation, pronunciation scoring, all scenarios). This matches Speak ($99/yr) and undercuts Duolingo Max ($168/yr). Your variable cost is AI/voice usage — cap free minutes accordingly and use Haiku + prompt caching to protect margins.

**MVP vs later.**
- **MVP**: (1) AI text+voice conversation in Mexican Spanish with Claude + STT/TTS; (2) corrective feedback via Claude JSON; (3) chunk-based FSRS review with audio; (4) 10-15 scripted scenarios; (5) basic streak/XP; (6) placement onboarding.
- **Later**: Azure pronunciation scoring + shadowing mode; the full slang/"native speaker mode"; adaptive Birdbrain-style difficulty; comprehensible-input video/listening library; leagues/social; expansion to other Spanish regions.

### AREA 3 — Informal / Slang / Real Mexican Spanish

**The textbook gap.** Real Mexican speech differs in (a) vocabulary (heavy slang), (b) speed and connected speech, (c) discourse markers/fillers, (d) pragmatics/register, and (e) diminutives. Learners with years of "standard" Spanish routinely can't follow casual chilango conversation.

**High-frequency, high-utility slang (the ones actually worth teaching first):**
- **güey/wey** — "dude/man"; by far the most ubiquitous; most Mexicans use it at least once per conversation; friendly among peers, can insult depending on tone. Often written "wey."
- **¿Qué onda?** — "what's up?"; the standard casual greeting.
- **neta** — "the truth/for real"; "¿neta?" = "really?/seriously?"
- **no manches / no mames** — "no way!/you're kidding!" — *critical register pair*: **no manches** is mild/acceptable in mixed company; **no mames** is vulgar (literally crude) and should be flagged as strong.
- **chido / padre** — "cool/awesome"; padre is slightly more universal, chido more youth/casual.
- **órale** — versatile: "right on!/let's go!/wow/okay."
- **ahorita** — diminutive of ahora; famously elastic — can mean "right now," "in a bit," or "eventually/never." A signature feature of Mexican Spanish.
- **mande** — polite "pardon?/what did you say?" (distinctively Mexican response to being called).
- **chamba** — "work/job"; **lana / feria** — "money"; **cruda** — "hangover."
- **sale / va** — "okay/sure/deal."
- **¡aguas!** — "watch out!/careful!"
- Affiliation: **carnal / cuate** — "buddy/close friend."
- Negative/quality: **gacho** — "bad/uncool/mean"; **chafa** — "cheap/low-quality/fake"; **naco** — "tacky/low-class" (can offend).
- Caution/vulgar tier (teach for *comprehension* with register warnings): **pinche** (~"damn/fucking" as intensifier), **cabrón** (insult or admiration by context), **pendejo** ("idiot"), **chingar** family (highly versatile, vulgar).

**Discourse markers, fillers, softeners (under-taught, make you sound native):** **este** ("um"), **pues** ("well"), **o sea** ("I mean/like"), **¿no?** and **¿verdad?** (tag questions seeking agreement), **¿mande?**, **a poco** ("really?/you don't say"), **ni modo** ("oh well/it is what it is"), **órale/sale** as backchannels. Teaching these as conversation glue dramatically improves naturalness.

**Diminutives (-ito/-ita).** Far more than "small" — they carry **pragmatic** weight: politeness, softening, affection. *ahorita* (softens "now"), *cafecito* (warm offer of coffee), *compadrito/Carlita* (affection/closeness), *poquito*, *suavecito*. Heavily used in Mexico and barely taught. Worth an explicit module on their *functions*, not just the morphology.

**Connected speech / fast-speech reductions** (essential for *listening*): consonant-to-vowel linking (*los amigos* → "lo-sa-mi-gos," *es importante* → "e-sim-por-tan-te"); vowel blending across word boundaries; **para → pa'**, **está → 'ta**, **-ado → -ao** (*cansado* → "cansao"), final/intervocalic **d** dropping (*ciudad* → "ciudá," *nada* → "naa"); *pa'l* (para el). Teach these as *recognition* targets so learners can decode rapid speech, then optionally for production.

**Prosody / intonation.** The chilango (Mexico City) accent has a distinctive "melodic," sing-song intonation. Teach rhythm/intonation via shadowing of authentic clips.

**usted vs tú in real usage.** Mexico is **tuteo** (tú for informal; no voseo except small southern pockets like Chiapas). But usted is used more than textbooks imply for respect/distance — with elders, strangers, service relationships, and (notably) sometimes *affectionately* with children/pets. Plural is always **ustedes** (no vosotros). Teach the *social calculus* of switching, not just the conjugations.

**Albures (awareness level).** Mexico's tradition of competitive sexual double-entendre wordplay; to "saber alburear" marks you as truly chilango. Rooted in everyday words (chile, huevos, etc.) given hidden meanings (e.g., "¿Te gusta el chile?"), often built so an innocent phrase decodes into something crude. **Recommendation: teach awareness only** — learners should *recognize* that innocent-sounding phrases may carry hidden meaning and that certain everyday words are albur-loaded, so they avoid accidental innuendo. Do not build production lessons around it; flag it as advanced cultural literacy.

**Politeness / pragmatic competence.** Mexican Spanish leans **indirect and softened** — diminutives, hedging, and elaborate courtesy formulas reduce bluntness. Direct textbook commands ("Dame…") can sound rude; "¿Me pasas…?" / "¿Me podrías…?" / "¿Sería tan amable…?" sound native. Teaching pragmatics (how to *not* sound rude or robotic) is a major differentiator.

**Regional variation (awareness).** Central/chilango (prestige, Mexico City), Northern (norteño, ranch/vaquero vocabulary, some English borrowing), and Southern/Yucatán (Maya substrate; final -n → -m, code-switching). Build for **chilango/central as the default**, flag regional differences at awareness level.

**Sourcing authentic content.** Comprehensible-input channels with Mexican voices: **Butterfly Spanish**, **Spanish After Hours** (Mexico), **Dreaming Spanish** (Spain-based but the gold standard for graded CI, with Mexican creators). Podcasts: **No Hay Tos** (Mexican, colloquial-focused), **Españolistos**, **Radio Ambulante** (pan-LatAm true stories). TV/film: **Club de Cuervos** (Mexican slang, fast speech), telenovelas, Mexican Netflix originals, **Easy Spanish** street interviews (authentic, subtitled). Use these as models for generating dialogue and as a recommended external listening library.

**How to sequence the colloquial layer.** Layer slang *on top of* a stable standard base: (1) build standard high-frequency core + functional scenarios; (2) once forms are stable, introduce a **"Native Speaker Mode"** that re-renders learned scenarios in colloquial register (chunks, fillers, reductions, diminutives); (3) explicitly teach **register-switching** — when each form is appropriate (with abuela vs. with cuates vs. at work); (4) front-load *comprehension* of fast/colloquial speech before requiring *production*; (5) gate vulgar items behind clear register warnings and teach the no manches/no mames distinction explicitly.

**"Native Speaker Mode" structure (recommendation).** A toggle on each scenario that swaps the "clean" version for the real one: same situation, but with güey, ¿qué onda?, reductions, diminutives, and discourse markers — with a tappable "register meter" (formal ↔ casual ↔ vulgar) on each phrase, audio at natural speed, and a "decode it" view showing the reduced→full mapping (pa'→para). Claude can generate both registers of any scenario from one prompt, and tag each phrase's register for the meter.

---

## Recommendations

**Stage 1 — Build the core loop (MVP, weeks 1-12).**
- Architect the "Learn → Practice → Apply" loop: teach target chunks (with audio + SRS), drill them, then an unscripted AI conversation that *uses* them. This is the scientifically-grounded core (input + pushed output + automatization).
- Tech: Claude (Haiku 4.5 for live turns, Sonnet 4.6 for grading) via Supabase Edge Functions; Whisper/ElevenLabs Scribe for STT; ElevenLabs es-MX for TTS; structured JSON grading; FSRS for SRS. Ship as a responsive web app/PWA.
- Content: 10-15 functional scenarios in standard Mexican Spanish; placement onboarding; streaks tied to *conversations completed*, not time.
- **Benchmark to advance**: users complete a full unscripted conversation and retain target chunks at 90% FSRS retrievability; week-1 retention and conversation-completion rate beat your own engagement targets.

**Stage 2 — Differentiate on pronunciation + real Mexican Spanish (months 4-8).**
- Add **Azure Pronunciation Assessment** + a shadowing feature (proven to lift prosody/fluency).
- Ship **"Native Speaker Mode"**: colloquial re-renders, the register meter, connected-speech "decode" views, diminutive and discourse-marker modules, and the no manches/no mames register lesson. This is your wedge against Duolingo/Babbel.
- **Benchmark**: pronunciation scores improve measurably session-over-session; users can decode fast-speech reductions in listening tests.

**Stage 3 — Scale & retain (months 8+).**
- Adaptive difficulty (Birdbrain-style), a comprehensible-input listening library (curated Mexican CI/podcasts), leagues/social, albur *awareness* content, and expansion to other regions (reuse the engine; swap the slang/voice layer).
- Monetize: free tier with capped daily AI minutes → ~$99/yr premium. Protect margins with Haiku + prompt caching + batch pre-generation.

**What would change these recommendations:** If Anthropic ships a native low-latency voice API, collapse the STT→Claude→TTS chain onto it (lower latency, simpler). If conversion proves weak, shift the free/paid line so the *speaking* loop (your differentiator) is the paywalled hook. If pronunciation scoring proves low-value to users in testing, demote it and double down on conversation breadth.

## Caveats
- **Model/version and pricing flux**: Claude's exact model names and per-token prices change frequently; the $1/$5 (Haiku 4.5), $3/$15 (Sonnet 4.6), $5/$25 (Opus 4.8) tiers reflect the current structure as of mid-2026 but must be verified on Anthropic's live pricing page before you budget. Some very-latest model names (e.g., top-tier "Fable 5") could not be fully confirmed as generally available.
- **Claude is text-only**: all voice requires third-party STT/TTS; this is a firm constraint as of mid-2026 (no OpenAI-Realtime equivalent).
- **Pronunciation-scoring limits**: Azure's scores reflect *similarity to native training data*, are affected by mic quality/noise, and Microsoft recommends scenario-specific thresholds and human-in-the-loop for formal assessment — treat scores as feedback, not gospel.
- **Efficacy evidence is about receptive skills**: most app-efficacy studies (including Duolingo's) measure reading/listening, not speaking; your speaking-first thesis is well-grounded in SLA theory but under-tested commercially — instrument your own outcome data.
- **Slang dates and offends**: slang shifts generationally and regionally, and register errors (no mames in the wrong setting) can cause real social harm; keep the colloquial layer curated, register-tagged, and updated.
- **Vendor concentration**: leaning on Azure for STT+TTS+scoring simplifies ops but creates lock-in; abstract your speech layer behind an internal interface so you can swap providers.