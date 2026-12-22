# Hevy Arena

Hevy records your workouts. Arena discovers what kind of gym person you've become.

Independent companion for Hevy. This foundation serves a temporary bilingual status page and a Hono health endpoint at `/api/health`. It accepts no accounts or workout data. The visual identity is pending approval.

## Local development

Use Node 24 pinned in `.node-version`. On Windows x64 extract the matching official [Node archive](https://nodejs.org/dist/v24.24.0/) beneath `.tools/` after checking its SHA-256 against SHASUMS256.txt. The launcher uses that copy only for the command. From PowerShell run

```powershell
.\arena.cmd ci
.\arena.cmd run check
.\arena.cmd run test:e2e
.\arena.cmd run dev
```

With a matching Node installation elsewhere use npm directly. The check runs TypeScript, Vitest, Vite and a Wrangler deployment dry run. Browser tests use installed Chrome and a local Worker at 127.0.0.1:8787 with the built assets. Vite on localhost:3000 is currently frontend only.

## Operations

Cloudflare builds include the first 12 characters of the Git commit in the page's `arena-revision` meta tag. Compare it with `git rev-parse --short=12 origin/main` to verify automatic deployment. Local builds omit the tag unless WORKERS_CI_COMMIT_SHA is set.

The DB binding targets the hevy-arena D1 database in Western Europe. Apply versioned SQL with `npx wrangler d1 migrations apply DB --local` for local tests. Review and apply pending migrations separately with `--remote` before deploying dependent code. The initial table is reserved for short-lived OAuth state digests. No raw state values should be persisted.

Use the existing Worker `hevy-arena` at https://hevy-arena.fromfilipecruz.workers.dev. In Settings → Build connect cfilipecruz/hevy_arena, root /, production main, build `npm run check`, deploy `npx wrangler deploy`. Set build variable NODE_VERSION to 24.24.0. Keep non-production builds and preview URLs disabled until isolated. Verify the deployed revision, page, health and binding names after changes.

Keep HEVY_CLIENT_ID as dashboard text and HEVY_CLIENT_SECRET as a runtime secret. Wrangler keeps dashboard variables. Never duplicate either in build variables. For future local authentication enter development values manually in ignored `.dev.vars`. Never use the VITE_ prefix for credentials.

## Next validation

- Confirm registered redirects and read-workout access with the existing app. Validate webhook signatures, retries, edits, deletions and revocation. Keep refresh rotation serialized and tokens encrypted.
- Before a real account connects, implement disclosure, disconnect and deletion. Request Hevy review early for the private flow. Public verification and multiplayer remain conditional.
- Measure deployed CPU in Cloudflare Workers Metrics for isolated authentication and paginated historical sync runs. Record sample counts, batch sizes and CPU percentiles against the free 10 ms request budget. Do not substitute browser elapsed time or log identifiers. No measurements yet.
- Target Funniest Idea with a personalized first reveal, permanent progression while connected, collectible rewards, missions, self-challenges and weekly cards. Target feature freeze January 11 and submission January 15, 2027.
