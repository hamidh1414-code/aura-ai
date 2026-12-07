# AURA AI

### Think Beyond. Create the Future.

AURA AI is a multilingual AI assistant project, starting with a practical Persian- and English-language web MVP.

## What works today

- Email sign-up, sign-in, and password recovery
- AI chat through the AURA backend
- Persian and English interface
- User-controlled memory: explicitly save, view, replace, update, and remove saved notes
- Recent conversation history saved in this browser on this device (not synced across devices)
- Responsive web interface for mobile and desktop

## Privacy and data handling

- Account authentication and explicitly saved memory are handled through Supabase.
- Recent chat history is saved in browser local storage on this device; it is not a permanent server-side archive and is not synced across devices.
- Chat messages are sent to the AI service to generate replies.
- AURA should not be used to submit passwords, banking credentials, or other highly confidential information.
- Memory is saved only through an explicit user request or confirmation.

## Current limitations

This is an early MVP, not a finished commercial platform. The following are not yet implemented:

- Payments, subscriptions, and paid usage plans
- Admin dashboard and customer support console
- Permanent, cross-device conversation history
- File, image, and voice input
- External action integrations and a public developer API
- Enforced per-account usage quotas, billing, and production-grade abuse monitoring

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
