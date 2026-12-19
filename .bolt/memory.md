# Project memory

## Product intent & audience

- **NOVA HUB** — a community/entertainment web app restored from `NOVA-HUB-BOLT.zip` (GitHub source) into the project root.
- Core features (all preserved, treated as requirements): two games with shared leaderboards, an anime hype board, a music deck, live chat, direct messages requiring user accounts, custom links, and "Launchpad" learning activities.
- Audience: social/community users engaging with games, anime, and music content together.

## Brand personality & voice

- Community-hub feel: playful, social, entertainment-focused (inferred from feature set).

## Visual design & UX direction

- Inferred direction only — details to be confirmed as work proceeds: single hub layout exposing games, boards, chat, and links; shared design system across feature modules.

## Decisions, constraints & rationale

- ZIP contained a nested `NOVA-HUB` folder; files were flattened to the project root so the dev server/build tooling can find them — keep root structure flat going forward.
- Dependencies installed; type check + production build pass cleanly (verified).
- Backend is Supabase; database migration/table setup already exists with seeded data. Do not recreate or reseed tables — the app connects to the existing Supabase instance.
- Supabase connection config is read from app config/env; keep secrets out of memory and source.
- Accounts are required for direct messages and shared features (chat, leaderboards).
- In Bolt's environment the dev server runs automatically and cannot be started manually; production build success is used to verify compilation.

## Open questions & assumptions

- Assumed all existing features and DB data must be preserved unchanged (per user request).
- Exact visual/brand specs, typography, and color palette not yet observed — confirm from code as it's touched.
- Supabase credentials/keys location and rotation needs are unconfirmed; ensure they remain in secure storage.