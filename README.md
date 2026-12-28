# Hevy Arena

Hevy records your workouts. Arena discovers what kind of gym person you've become.

Independent companion for Hevy. Night Press is the approved direction. Production remains the sync pilot. This candidate includes the private individual experience in English and European Portuguese. See the [authoritative product roadmap](docs/ROADMAP.md), [technical inventory](docs/archive/INVENTORY.md) and [local review](docs/archive/PRIVATE_REVIEW.md).

Using project Node 24, run `npm run check` then `npm run test:e2e`. Open the local build with `npx wrangler dev --local` and visit `/?demo` for eight fictional histories. Try [Quests → Replay sample week](docs/archive/NAVIGATION.md) or test the [local shared inbox](docs/reference/SOCIAL_LOCAL.md) in separate browser profiles. Never use a real invitation for a demo. Apply migrations through 0010 locally for the integrated candidate. [Private saves](docs/reference/PRIVATE_PROGRESS.md) require opt-in and settled history. Production migration and activation require separate approval.

## Private 24-hour test

The registered app grants read-workout, read-exercise and read-profile. The integration reads workout history, individual workouts and change events. The earlier one-shot developer check confirmed live OAuth access. The persistent test requires a fresh invitation and authorization. Keep it restricted to the developer. The public page has no sign-up.

With project Node and authenticated Wrangler, run `node scripts/invite.mjs --smoke` for a synthetic production denial and replay check. Run `node scripts/invite.mjs` to create a private one-use Windows shortcut in .tools. Both commands write invitation digests to remote D1 and clear expired digests. Never share the shortcut. It expires in one hour. The invitation is exchanged for a ten-minute browser-bound state. Result fragments are informational. Only an opaque HttpOnly cookie checked against D1 opens a session.

- Store ARENA_TOKEN_KEY as a separate Worker secret containing 32 random bytes encoded in base64. AES-GCM binds each token pair to its session digest. Never replace this key while sessions exist. Store digests of account and workout IDs and workout start times. The local candidate also records a nullable qualifying-set flag. Pending webhook IDs are temporarily encrypted. No notes, exercises or raw responses are retained.
- Browser requests advance the initial history by five records per page. D1 batches update the cursor and deduplicate activity together. A ten-minute cron resumes incomplete history and refreshes expiring grants for up to two sessions per run. Once the history pass finishes, the browser or scheduled job checks for changes. A failed or ambiguous refresh ends the connection to avoid reusing a spent token. Retry via a new invitation.
- Disconnect in Arena first to erase the connection and associated rows in one cascading delete. Also remove the authorization in Hevy under Settings → Apps and AI plugins. Remote revocation is detected on rejected access or refresh. Scheduled cleanup purges expired connections after 24 hours at its next successful run. After restoring backups, reapply deletions before enabling access.
- Live developer testing confirmed workout access, history sync, creation, deletion reconciliation and automatic token renewal. See [integration review preparation](docs/HEVY_REVIEW.md) for the remaining checks.

## Signed workout notifications

The webhook endpoint accepts POST requests at `https://hevy-arena.fromfilipecruz.workers.dev/api/webhooks/hevy`. Hevy must send its HMAC-SHA256 signature over the exact request bytes. A valid workout.created event for an active session is queued in D1 before HTTP 200. Only the encrypted workout ID and queue metadata are retained. The Worker requests that workout using the connected account's authorization. Existing session locks, refresh handling and activity uniqueness apply. Disconnect deletes queued work. The ten-minute scheduled job recovers pending deliveries with backoff. Missing workouts are dropped after four 404 responses. This covers creation only.

## Changes and deletions

Migration 0004 adds a per-session cursor and temporary staging rows. After initial sync, the existing ten-minute job or an open browser reads /v1/workouts/events in pages of five. Start at connection time with a five-minute overlap. Each pass records its start time before fetching, keeps the first change per workout in newest-first order and commits the results with the next watermark in one D1 batch. Updates refresh start times and recover missed workouts. Only explicit deleted events remove activity and pending notifications. Failed or malformed pages leave the cursor in place for retry. Disconnect removes staged changes too. This is incremental reconciliation, not a full audit of historical pagination gaps.

The owner registered the production webhook after PR #1. PR #2 added reconciliation. Both migrations are applied. Never use production bindings or secrets in preview builds.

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

Use the existing Worker `hevy-arena` at https://hevy-arena.fromfilipecruz.workers.dev. In Settings → Builds → Production connect cfilipecruz/hevy_arena, root /, production main, build `npm run check`, deploy `npx wrangler deploy`. Set build variable NODE_VERSION to 24.24.0. Under Settings → Builds → Previews Base, turn off **Builds for Preview branches**. Disabling preview URLs alone still allows branch builds to run. Leave preview URLs disabled and never reuse the production D1 database for previews. Run `npm run check` and `npm run test:e2e` locally on every feature branch before merging through a pull request. Verify the deployed revision, page, health and binding names after changes.

Keep HEVY_CLIENT_ID as dashboard text and HEVY_CLIENT_SECRET as a runtime secret. Wrangler keeps dashboard variables. Never duplicate either in build variables. For future local authentication enter development values manually in ignored `.dev.vars`. Never use the VITE_ prefix for credentials.

## Performance and validation

The December 23, 2026 follow-up (00:34–00:48 UTC, 33 mixed requests, zero Worker errors) measured CPU P50 1.777 ms, P90 5.027 ms and P99 24.032 ms. The high minute coincided with renewal and reconciliation. This does not isolate a cause. Repeat around the next renewal and active backfill. Track calls, error outcomes and P99 separately from idle traffic. Stay within the free plan and investigate any CPU-limit errors before expanding access.

- Synthetic tests cover edits to start times, rollback, disconnect and revocation. Confirm these with the owner before live testing. Scheduled renewal now yields before the next page, which may delay background processing by one ten-minute interval.
- Request Hevy review early for the private flow. Public verification and multiplayer remain conditional.
- Measure deployed CPU in Cloudflare Workers Metrics for isolated authentication and paginated historical sync runs. Record sample counts, batch sizes and CPU percentiles against the free 10 ms request budget. Do not substitute browser elapsed time or log identifiers. During the December 22, 2026 sign-in and initial sync window (23:30–23:36 UTC), Cloudflare reported 135 requests and zero Worker errors, with CPU P50 of 3.666 ms, P90 of 6.115 ms and P99 of 9.640 ms. These measurements combine routes and predate the webhook release.
- Target Funniest Idea with a personalized first reveal, permanent progression while connected, collectible rewards, missions, self-challenges and weekly cards. Target feature freeze January 11 and submission January 15, 2027.
