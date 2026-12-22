# Hevy Arena

Hevy records your workouts. Arena discovers what kind of gym person you've become.

Independent companion for Hevy. The public page is a temporary bilingual status screen. The visual identity is pending approval.

## Developer-only OAuth check

The private check reports a short reference for the failed step. A token reference means the exchange failed. A workouts reference means the exchange succeeded but reading workouts failed. Share only the reference, never the callback URL. Provider response bodies and credentials must remain private.

The portal lists read-workout, read-exercise and read-profile. Only the workout endpoint is called. Confirm scope minimization with Hevy before opening testing to others. The current flow uses the registered localhost:3000 and production origins and /api/auth/hevy/callback. Use production for the private test. The webhook is still unregistered.

With project Node and authenticated Wrangler, run `node scripts/invite.mjs --smoke` for a synthetic production denial and replay check. Run `node scripts/invite.mjs` to create a private one-use Windows shortcut in .tools. Both commands write invitation digests to remote D1 and clear expired digests. Never share the shortcut. It expires in one hour. The test exchanges the invitation for a browser-bound state valid for ten minutes. It fetches one page with at most one workout and discards all provider data. Result fragments are informational only and never establish a session. Disconnect in Hevy after testing.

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
