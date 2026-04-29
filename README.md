# oRIGIN

**Where your track record begins.**

The first social network built on verified human judgment. Make public
predictions, commitments, and recommendations. The community resolves them.
Over time, you build something AI can't fake — a public, verifiable record
of being right.

## Stack

- **Next.js 14** (App Router) + **TypeScript** + **Tailwind v4**
- **shadcn/ui** for primitives, **Framer Motion** for micro-interactions
- **Supabase** (Postgres + Auth + RLS) — optional, app falls back to a
  clickable in-memory demo if credentials are missing
- **Upstash Redis** — optional, for rate limits and cached leaderboards
- Everything fits comfortably in free tiers at early scale

## Getting started

```bash
pnpm install
pnpm dev
```

No environment variables required. The app boots in **demo mode** with an
in-memory store and seed data — good for clicking around, sharing a preview
link, or demoing to your first users.

## Going live (Supabase)

1. Create a Supabase project at https://supabase.com/dashboard
2. Copy `.env.example` → `.env.local` and fill in:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
3. Open the SQL editor and paste `supabase/migrations/0001_init.sql`
4. (Optional) Enable Google/GitHub providers in **Authentication → Providers**
5. `pnpm dev` — the app will now persist data and use real auth

## Upstash (optional)

Create a Redis DB at https://console.upstash.com and set:

```
UPSTASH_REDIS_REST_URL=...
UPSTASH_REDIS_REST_TOKEN=...
```

The app uses it for rate-limiting and leaderboard caching.

## Project structure

```
src/
  app/
    (app)/            App-shell pages (feed, profile, leaderboard, ...)
    actions/          Server actions
    page.tsx          Landing page
  components/
    app-shell/        Sidebar + bottom nav
    claim/            Post/compose/vote/thread UI
    profile/          Track record + follow + editor
    ui/               shadcn primitives
  lib/
    db.ts             Unified data access (demo or Supabase)
    demo/             In-memory store + seed
    supabase/         Supabase client factories
    reputation.ts     Wilson score + calibration tiers
    constants.ts      Categories, claim types, etc.
supabase/
  migrations/
    0001_init.sql     Full schema + RLS + triggers
```

## Deploying

Deploys cleanly to Vercel with zero config. Add the `.env.local` vars in
the Vercel project's **Settings → Environment Variables**.

## License

MIT
