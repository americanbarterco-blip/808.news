# 808.news

**Independent Hawaii regional news edition.**

808.news covers all eight Hawaiian island areas in one publication:

- Oahu
- Maui
- Hawaii Island
- Kauai
- Molokai
- Lanai
- Niihau
- Kahoolawe

English and Spanish editions are part of the initial build.

## Repository layout

- `application/` — public website, editorial interface, island pages, Spanish pages, and static assets
- `config/` — 808 edition configuration
- `docs/` — migration scope, parity inventory, deployment checklist, and status
- `scripts/` — repository validation tools
- `.github/workflows/` — 808-only validation automation

## Current status

The standalone repository has been created and the initial application foundation has been imported. The sitemap contains 34 canonical 808.news URLs, and every sitemap route currently maps to a file in `application/`.

This is **not yet a production launch**. Remaining work includes completing the full asset and runtime transfer, auditing all copied Tennessee/423 references, verifying bilingual publishing, provisioning independent 808 Cloudflare and Supabase resources, and testing the live domain.

## Isolation requirement

This repository must use its own GitHub Actions secrets, Cloudflare Worker and zone, and Supabase project. Never deploy this code with 423.news production credentials, databases, or routes.
