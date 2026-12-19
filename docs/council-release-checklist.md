# AURA AI Council — Release Checklist

This checklist is for the repository owner/operator. Do not mark the council as live until every item is verified.

## Code now present on main

- `council.js`: five-advisor room UI, typed prompt, optional browser speech recognition, device speech playback.
- `index.html`: loads the council module inside the signed-in chat area.
- `supabase/functions/hello-world/index.ts`: authenticated `council_turn` action returning five structured advisor assessments and moderator synthesis.
- `docs/voice-council-spec.md`: product and security specification.

## Deployment

The repository changes alone do not deploy the Supabase Edge Function. From an authenticated Supabase CLI environment:

```bash
supabase link --project-ref twthxdbjuirhmrzabavn
supabase functions deploy hello-world
```

Keep `OPENAI_API_KEY` configured as a Supabase Edge Function secret. Never put it in browser code.

The static site must also be published from the configured GitHub Pages source. Verify the Pages deployment after pushing; do not assume a successful Git commit means the website is updated.

## Smoke tests

1. Open AURA and sign in.
2. Confirm the council button appears inside the signed-in chat.
3. Submit a Persian business question.
4. Confirm five distinct advisor cards appear, each with a risk statement.
5. Confirm the moderator summary and disagreement section appear.
6. Try the microphone button. If the browser does not support Persian speech recognition, type the question instead.
7. Try device speech playback. Browser speech synthesis may expose only one Persian voice; this is a temporary playback fallback, not five separate generated voices.
8. Confirm ordinary AURA chat still works.
9. Confirm an unauthenticated request to `council_turn` is rejected.
10. Check Supabase function logs for errors and verify usage metering behavior.

## Not yet delivered

- Five independently generated Persian voices.
- Guaranteed distinct accents/voice identities.
- Native realtime multi-party audio conversation.
- Persisted council session transcripts and saved decision reports.
- Verified deployment to GitHub Pages and Supabase production.

## Voice architecture decision

Do not build a new integration on the legacy Speech API models `tts-1`, `tts-1-hd`, or `gpt-4o-mini-tts`: official documentation says they are scheduled to shut down on 2027-01-06. Evaluate the current GPT-Live/Realtime path and test Persian quality, voice selection, interruption, latency, and cost before selecting the production voice architecture.
