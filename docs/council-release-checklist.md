# AURA AI Council — Release Checklist

Do not mark the council as live until deployment and end-to-end audio tests pass.

## Implemented in the repository

- Five fictional adult feminine advisor personas: Ava (strategy), Nika (technology), Raha (market), Mana (sales/marketing), and Yalda (finance/risk).
- Text council flow, five structured assessments, disagreements, and moderator summary.
- Council session persistence and history UI.
- Admin-gated prompt-to-voice creation through the server; voice IDs remain in the private Supabase schema.
- Authenticated GPT-Live WebRTC session creation for sequential advisor playback.
- Browser/device speech fallback and a stop control.

## Voice capability limits

- Prompt-generated custom voices are supported by GPT-Live, not the Realtime or legacy Speech endpoints.
- OpenAI documents prompt-generated custom voices as supporting English accents. Persian pronunciation and the five voices' distinction are not guaranteed; they must be auditioned in Persian before release.
- The API returns voice metadata and an ID, not preview audio. Voice creation is free, but using voices in GPT-Live sessions is billed at regular session rates.
- Voices are synthetic and must be disclosed as AI-generated. Do not imitate real people.
- Current playback uses one separate Live session per advisor in sequence, plus Ava for the moderator summary. This is not a simultaneous five-way voice conference.

## Supabase deployment prerequisites

1. Apply migrations in order:
   - `supabase/migrations/20261219000100_council_sessions.sql`
   - `supabase/migrations/20261219000200_private_council_voice_catalog.sql`
2. Set Edge Function secrets:
   - `OPENAI_API_KEY`
   - `AURA_ADMIN_EMAILS` — comma-separated allowlist of administrator login emails, lowercase preferred.
   - Ensure `SUPABASE_SERVICE_ROLE_KEY` is available to the Edge Function runtime.
3. Deploy the function:
   ```bash
   supabase link --project-ref twthxdbjuirhmrzabavn
   supabase functions deploy hello-world
   ```
4. Publish the static site from the configured GitHub Pages source.

Never place the OpenAI API key or service-role key in browser code.

## Required end-to-end tests

1. Sign in as an allowlisted administrator and confirm only that account sees the voice-creation control.
2. Create the five prompt voices once; confirm all five IDs are stored in `private.council_voice_catalog`.
3. Sign in as a normal user and confirm the custom playback control appears when all five voices are ready.
4. Ask a Persian question and confirm all five text assessments and the moderator summary appear.
5. Play the five advisors in order and verify each voice, Persian intelligibility, and that no advisor is skipped or overlapped.
6. Stop playback midway and verify the audio connection closes and the next advisor does not start.
7. Test a failed API request, missing voice, expired login, and unavailable network; show a useful error without leaving the UI stuck.
8. Verify ordinary AURA chat and the existing council history still work.
9. Review Supabase function logs and OpenAI usage/cost after the test.

## Not verified yet

- Supabase migrations applied to the live project.
- Edge Function deployed with the required secrets.
- GitHub Pages deployment of the latest commit.
- Actual creation or audition of the five voices.
- Persian voice quality, latency, sequential playback, and stop behavior on the target Android device.
- Production readiness.

A successful GitHub commit is not evidence that Supabase or GitHub Pages has deployed successfully.
