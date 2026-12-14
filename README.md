# אינפי 2 · מרכז הקורס

A private study hub for Infinitesimal Calculus 2 (Open University course 20475). It shows what to study now, tracks missions, Regev sittings, theorem cards and past exams, and syncs progress between laptop and phone. It reads today's shift from Google Calendar to suggest how much study fits the day.

Single user. Sign-in is with Google, and only the emails in `ALLOWED_EMAILS` can get in.

## Stack

| Part | Choice |
| --- | --- |
| App | Next.js 16 (App Router, Cache Components), React 19, TypeScript |
| Styling | The hub's own stylesheet (`src/hub/hub.css`) plus Tailwind v4 utilities, without preflight |
| Auth | Better Auth with Google OAuth (offline access, `calendar.readonly`). OAuth tokens are encrypted at rest |
| Database | Postgres on Supabase, via Drizzle ORM and postgres.js. RLS is on for every table, with no policies, so Supabase's public API can't read them |
| Hosting | Vercel Hobby, functions in `iad1` (Washington, D.C.), next to the Supabase database, so each request makes its several database round trips locally |
| Offline | Web app manifest and a small service worker. Progress made offline stays in localStorage and syncs when back online |
| Tests | Vitest (unit) and Playwright (e2e, desktop and phone) in GitHub Actions |

## How it fits together

```
src/
  app/
    page.tsx               signed-in hub (redirects to /signin otherwise)
    signin/                Google sign-in
    api/auth/[...all]      Better Auth
    api/state              GET / PUT the study state (optimistic versioning)
    api/state/import       replace state from a progress file
    api/export             download a backup (same format as the import)
    api/calendar           today's shift events only, from the primary calendar
    api/health             liveness + database check
    manifest.ts            PWA manifest
  hub/
    markup.ts, hub.css     the hub's HTML and styles (ported from the claude.ai version)
    engine.js              renders and updates the hub from the state
    HubApp.tsx             mounts the engine and wires sync, calendar and import
  content/course.ts        course content: links, missions, units, weeks, sittings, theorems
  lib/
    sync.ts, merge.ts      client sync with three-way merge on conflicts
    shifts.ts              day type from shift events
    auth.ts, session.ts    Better Auth config and the "current user" helper
    state.ts, state-repo.ts  state validation and storage
  db/                      Drizzle schema and connection
drizzle/                   SQL migrations
scripts/                   migrate.mjs (runs before production builds), import-progress.ts
```

**Sync.** The state is one JSON document per user with a version number. Each save sends the version it was based on. If another device saved in the meantime, the server answers 409 with its copy, the client merges the two three-way (`lib/merge.ts`), and saves again. Edits to different things on two devices are both kept. If the same field was changed on both, the device saving now wins.

**Calendar.** `/api/calendar` asks Google for events from 36 hours ago to 48 hours ahead, and returns only events whose title contains "shift" or "משמרת". The browser turns them into a day type (`lib/shifts.ts`). While the Google OAuth app is in Testing mode, Google expires the refresh token after 7 days. When that happens, the hub shows a "reconnect calendar" button and everything else keeps working.

## Environment variables

See `.env.example`. On Vercel:

| Variable | Where it comes from | Environments |
| --- | --- | --- |
| `POSTGRES_URL`, `POSTGRES_URL_NON_POOLING` (+ others) | Supabase integration (Vercel Marketplace) | all |
| `BETTER_AUTH_SECRET` | optional. Without it, a key is derived (HKDF) from the Supabase integration's secret | Production, Preview |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Google Cloud > Google Auth Platform > Clients | Production |
| `ALLOWED_EMAILS` | your Google account(s), comma-separated | all |
| `BETTER_AUTH_URL` | optional; production derives it from `VERCEL_PROJECT_PRODUCTION_URL` | Production |

Never commit real values. Only `.env.example` is tracked.

## Local development

```bash
npm install
cp .env.example .env.local        # fill in values; a local Postgres is enough
npm run db:migrate
npm run dev                       # http://localhost:3000
```

Google sign-in works locally if the OAuth client also lists `http://localhost:3000/api/auth/callback/google`.

Checks:

```bash
npm run lint && npm run typecheck && npm test
npm run build && npx playwright test   # needs DATABASE_URL with migrations applied
```

The e2e tests sign in with a test-only cookie. It works only when the server runs with `E2E_AUTH_BYPASS=1` and is not on Vercel (Vercel always sets `VERCEL=1`, which turns it off).

## Deploying

- Pushing to `main` deploys to production. Every pull request gets a preview deployment and a CI run.
- Preview deployments are behind Vercel Authentication. Google sign-in only works on the production domain and localhost, because Google needs exact redirect URIs.
- `npm run vercel-build` runs `scripts/migrate.mjs` first, but only for production builds, and then `next build`. If a migration fails, the build fails and the current production deployment keeps serving.

### Database migrations

1. Change `src/db/schema.ts`, then run `npm run db:generate` and commit the new file in `drizzle/`.
2. Keep every migration backwards compatible with the code that's currently live. Add tables or nullable columns, backfill, and only drop or rename in a later release once nothing reads the old shape. That keeps deploys zero-downtime and makes an instant rollback safe.
3. Preview deployments share the production database (single-user app, free tier). So don't merge a migration and its code separately in a way that breaks either one.

## Rollback

- **Bad deploy:** in Vercel go to Project > Deployments, choose the last good deployment, and click **Instant Rollback**. Or ask Claude to run `request_rollback`. This takes seconds and needs no rebuild.
- **Bad migration:** migrations are additive (see above), so rolling the app back is enough. Then fix forward with a new migration. Don't edit or delete applied migration files.
- **Lost or corrupted progress:** download backups now and then (footer > "הורדת גיבוי"). To restore, use footer > "ייבוא מקובץ", or `npm run import-progress -- backup.json you@gmail.com` with `DATABASE_URL` set.
- **Locked out:** check `ALLOWED_EMAILS`, and the OAuth client's redirect URI `https://<domain>/api/auth/callback/google`.

## Privacy

No analytics or third-party trackers. Fonts are self-hosted. Links to course materials go to `opal.openu.ac.il` in a new tab and need your OU login. The app never proxies or stores course files.
