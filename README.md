# AURA AI

### Think Beyond. Create the Future.

AURA AI is a multilingual AI assistant project, starting with a practical Persian- and English-language web MVP.

## What works today

- Email sign-up, sign-in, and password recovery
- AI chat through the AURA backend
- Persian and English interface
- User-controlled memory: explicitly save, view, replace, update, and remove saved notes
- Recent conversation history saved locally, with optional cloud sync after the database migration is applied
- Read-only admin overview (requires the server-side administrator allowlist)
- Responsive web interface for mobile and desktop

## Privacy and data handling

- Account authentication and explicitly saved memory are handled through Supabase.
- Recent chat history is saved in browser local storage on this device; it is not a permanent server-side archive and is not synced across devices.
- Chat messages are sent to the AI service to generate replies.
- AURA should not be used to submit passwords, banking credentials, or other highly confidential information.
- Memory is saved only when the user sends the explicit command `یادت بسپار: ...`.

## Current limitations

This is an early MVP, not a finished commercial platform. The following are not yet implemented:

- Payments, subscriptions, and paid usage plans
- Customer support console
- Permanent, cross-device conversation history until the cloud-history migration is applied
- File, image, and voice input
- External action integrations and a public developer API
- Daily quota enforcement is implemented in the backend, but remains inactive until its SQL migration is applied

## Brand

- Product: AURA AI
- Motto: Think Beyond. Create the Future.
- Colors: Emerald green and gold
- Languages: Persian and English

## Development roadmap

1. Stabilize the core chat and account experience.
2. Improve privacy, reliability, and mobile usability.
3. Add transparent usage limits and a small pilot plan.
4. Integrate a payment provider after the required business account and credentials are available.
5. Expand tools, multimodal capabilities, and additional languages.

## Project status

Early MVP / active development. Features listed under "What works today" describe the current implementation; roadmap items are plans, not existing features.

## Usage metering setup (not billing)

A migration is provided at `supabase/migrations/202612070001_aura_usage_events.sql`.
It creates a per-user usage-events table that stores message and reply character counts only; it does not store chat content, calculate exact model tokens, enforce quotas, or charge users.

Before usage events can be recorded, an administrator must apply that SQL migration in the Supabase SQL Editor. Until then, the chat remains available and the optional usage insert is skipped safely. Do not treat these events as billing records.


## AI model configuration

The Edge Function uses `AURA_MODEL` when that environment variable is set; otherwise it currently defaults to `gpt-6-luna`. Verify that the selected model ID is available to the API project associated with `OPENAI_API_KEY` before production use. ChatGPT subscription model access does not automatically grant API access.

## Admin dashboard

The chat UI includes an admin overview action, but the Edge Function authorizes it only when the signed-in account email exactly matches one of the comma-separated addresses in the Supabase Edge Function secret `AURA_ADMIN_EMAILS`. Set this secret to the intended administrator email address(es); never place the allowlist in frontend code. The overview reports aggregate usage, quota, cloud-history readiness, and subscription counts only. It depends on the database migrations being applied. Missing tables are reported as unavailable; they do not grant access or change subscription state. The dashboard is read-only and does not process payments or activate plans.

## Subscription and payment foundation

Migration `202612070004_aura_subscriptions.sql` creates a read-only-for-users subscription entitlement table for `free`, `plus`, and `pro` plans. Only the Supabase service role can write subscription state. This is a database foundation, not a live payment integration: no checkout, payment provider, webhook verification, prices, or paid access activation are configured. Do not activate paid plans until a supported provider and verified server-side webhook are implemented. Apply this migration only after the earlier migrations.

## Cloud conversation history

The frontend syncs the signed-in user's latest 16 messages with `aura_chat_history` using the user's Supabase session. Row-level security restricts select/insert/update/delete to `auth.uid() = user_id`. Local browser history remains as a fallback. To enable cross-device sync, apply migration `202612070003_aura_chat_history.sql` after the two earlier migrations in the Supabase SQL Editor. Until that migration is applied, chat continues to use local browser storage and reports that cloud history is unavailable. The cloud row stores message text; users should avoid sharing sensitive information in chats.

## Daily trial quota setup

The backend includes a 50-request-per-account daily trial quota. It checks and increments usage atomically before making an AI request, and returns HTTP 429 when the limit is reached. The backend deployment alone does not activate the quota: an administrator must apply `supabase/migrations/202612070002_aura_daily_quota.sql` in the Supabase SQL Editor. Until that migration is applied, the function deliberately fails open so chat remains available. The quota resets at 00:00 UTC. Requests that reach the quota check may count even if the upstream AI request later fails.

## Database activation checklist

For easier setup, a combined script is available at `supabase/SETUP_ALL.sql`. Open Supabase Dashboard → SQL Editor → New query, paste the full contents of that file, and run it once. Alternatively, apply the individual migrations below in this exact order:

1. `supabase/migrations/202612070001_aura_usage_events.sql` — usage reporting.
2. `supabase/migrations/202612070002_aura_daily_quota.sql` — daily trial quota.
3. `supabase/migrations/202612070003_aura_chat_history.sql` — per-account cloud chat history.
4. `supabase/migrations/202612070004_aura_subscriptions.sql` — subscription entitlement records.

The GitHub workflows deploy the static site and Edge Function; they do not execute SQL migrations. Until the migrations are applied, the related database-backed features remain unavailable. Configure the Supabase Edge Function secret `AURA_ADMIN_EMAILS` with the exact administrator email address(es), separated by commas, before using the admin dashboard. Never expose the service-role key in the browser or commit it to this repository.
