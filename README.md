# NOVA HUB

A React + TypeScript + Vite gaming, media, chat and learning hub.

## Included

- **ARENA:** Reflex Arena and Frost Runner (existing project games).
- **VAULT:** anime discovery / hype area (requires Supabase data).
- **DECK:** music and soundboard area.
- **RELAY / INBOX:** chat and direct messaging (requires Supabase configuration and migrations).
- **LINKS:** STAR Games and Launchpad Schoolhouse shortcuts, plus custom links saved in the current browser.
- **LAUNCHPAD:** original space-learning activities: lessons, planet fact cards, a multiple-choice quiz and an orbit concept lab.

## Run locally

1. Install Node.js 20 or later.
2. Run `npm install`.
3. Run `npm run dev`.
4. Open the local URL printed by Vite.

## Supabase setup (for shared accounts, chat and database-backed features)

1. Create a Supabase project.
2. Copy `.env.example` to `.env` and fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
3. Apply the SQL files in `supabase/migrations/` to your Supabase project, in filename order.
4. Configure Supabase Auth and review the SQL row-level security policies before deploying.

The app is structured to build without Supabase credentials, but authentication, shared chat, inbox and database-backed anime data will not work until Supabase is configured. Do not put a Supabase service-role key in frontend environment variables.

## Links

- STAR Games: https://sites.google.com/online.houstonisd.org/star/g2mes-v2-readme/letter-a?authuser=0
- Launchpad Schoolhouse: https://thelaunchpadschoolhouse.com/#HQ

The Launchpad activities in NOVA HUB are original mini activities inspired by general space-learning themes; they are not copies of the external website's proprietary games or content. The original site is also linked directly.
