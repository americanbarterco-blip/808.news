# 808.news

Independent Hawaii regional news edition covering Oahu, Maui, Hawaii Island, Kauai, Molokai, Lanai, Niihau, and Kahoolawe.

This repository is the standalone home for the 808.news edition. It is intentionally separate from the 423.news production repository and must use its own Cloudflare deployment, secrets, and Supabase project.

## Project status

The initial migration source is being transferred from the 808 edition workspace. The site is not considered production-ready until the full application, bilingual editorial workflow, isolated backend, domain routing, and live health checks have been validated.

## Structure

- `application/` — public website and static application assets
- `docs/` — migration, parity, and deployment notes
- `.github/workflows/` — 808-only CI and deployment automation (to be added after isolation checks)

## Deployment safety

Never deploy this repository using 423.news credentials, secrets, database, or production routes.
