# AURA AI Voice Council — Product & Technical Specification

Status: specification committed; voice feature is not implemented yet.

## Product goal

Add a Persian-first, five-advisor voice meeting room to AURA AI. The user speaks naturally and receives spoken answers from five distinct AI advisor personas. The system is turn-based (never five simultaneous audio streams) so speech remains intelligible and costs are controlled.

## Advisors

| Persona | Responsibility | Speaking style |
|---|---|---|
| Ava (آوا) | Strategy, business model, growth | Decisive, executive |
| Nika (نیکا) | AI, software, technical feasibility | Precise, analytical |
| Raha (رها) | Iran/global market, demand, competitors | Skeptical, evidence-led |
| Mana (مانا) | Marketing, brand, sales, customer acquisition | Energetic, creative |
| Yalda (یلدا) | Finance, cash flow, pricing, risk | Calm, numerical |

These are original fictional AI personas. Do not imitate the voices or identities of real people.

## Meeting flow

1. User starts a meeting and grants microphone permission.
2. Speech-to-text produces a Persian transcript; the transcript is editable before submission when needed.
3. AURA moderator classifies the request and sends the same brief plus relevant business context to the five advisors.
4. Advisors respond in parallel as text, each with a strict role and concise output.
5. Moderator identifies disagreements, asks targeted rebuttals where useful, and chooses a speaking order.
6. Text-to-speech generates each advisor's audio sequentially. The UI highlights the active speaker and offers pause, replay, mute, and interrupt.
7. Moderator delivers a final decision memo: recommendation, evidence, assumptions, risks, next actions, owner, and measurable success criteria.
8. User can save the transcript and decision memo to their AURA account.

## Debate protocol

- First round: each advisor gives a short independent assessment.
- Second round: only material disagreements are debated; no artificial disagreement.
- Final round: each advisor states one key risk or condition.
- Moderator synthesizes; it must not hide unresolved disagreement.
- Label facts, estimates, assumptions, and unknowns separately.
- For market claims, request sources or mark them as unverified. Never invent research, sales, citations, or expert participation.
- For financial decisions, show calculations and downside scenarios; do not present the system as a licensed financial adviser.

## Initial UI

Route/section: «اتاق شورای AURA»

Main controls:
- شروع جلسه / پایان جلسه
- microphone state and permission indicator
- live transcript
- five advisor tiles with avatar, name, specialty, and speaking state
- pause / resume / interrupt / replay
- text input fallback
- meeting duration and usage estimate
- save meeting, export summary

Responsive RTL Persian layout. Emerald and gold visual system consistent with AURA. English labels may be added later.

## Recommended architecture

Keep the existing static web MVP working. Add the council as a separately loaded feature module rather than rewriting the current single-page app.

Browser:
- microphone capture with explicit permission
- push-to-talk / voice activity detection
- transcript and playback queue
- sequential audio player and interrupt handling

Server (Supabase Edge Function):
- authenticate using the existing Supabase user session
- validate request size, language, and advisor IDs
- load only the minimum user-approved business context
- call the configured AI provider using server-side secrets
- return structured advisor responses and moderator summary
- record usage metadata, not raw audio by default

Speech services:
- speech-to-text: Persian-capable transcription
- text-to-speech: Persian voices with distinct, licensed voice IDs
- do not assume that a ChatGPT subscription includes API credits
- do not expose provider keys in browser code

Suggested endpoints:
- `council-session`: create session and return session ID
- `council-turn`: accept transcript and return advisor text responses plus speaking order
- `council-speech`: synthesize one advisor utterance at a time
- `council-save`: persist user-approved transcript and decision memo

Suggested tables:
- `council_sessions`: id, user_id, title, language, status, created_at, ended_at
- `council_turns`: id, session_id, user_id, turn_index, speaker_id, text, created_at
- `council_summaries`: id, session_id, user_id, decision_json, created_at
- `council_usage_events`: id, user_id, session_id, service, characters_or_seconds, created_at

All tables must have Row Level Security. Policies must restrict access to rows where `auth.uid() = user_id`. Never store provider secrets in these tables or frontend code. Audio retention should be off by default; store audio only after an explicit user choice and with a clear retention policy.

## Cost and reliability controls

- Generate text responses first; synthesize only the selected spoken turns.
- Use concise per-advisor response limits and a configurable maximum number of debate rounds.
- Cache no private user content across accounts.
- Show a usage estimate before long sessions and a usage summary afterward.
- Add request timeouts, retries with limits, and graceful text-only fallback.
- If API credit is unavailable, show a clear message and preserve the transcript; do not simulate successful speech.

## Acceptance criteria for the first usable release

1. A signed-in user can open the council room on mobile and desktop.
2. User can type or dictate a Persian question.
3. All five advisors return distinct role-consistent text responses.
4. Moderator creates a useful synthesis and highlights real disagreements.
5. Audio plays one advisor at a time with speaker identity visible.
6. User can interrupt playback and continue by text.
7. Session and summary save only to the authenticated user's account.
8. No secrets appear in frontend code; RLS tests pass.
9. Text-only mode works if microphone or TTS is unavailable.
10. Existing AURA login and chat remain functional.

## Implementation order

1. Add the council UI and five persona prompts in text-only mode.
2. Implement the moderator and structured debate response format.
3. Add session persistence and RLS migrations.
4. Add Persian speech recognition.
5. Add sequential TTS playback and interruption.
6. Add usage metering, error handling, and mobile testing.

## Current repository observation

The current repository is a static HTML/JavaScript MVP. Its README lists voice input as not implemented. Build the council as an incremental addition; do not replace the working authentication/chat flow or assume a React/Vite project exists.
