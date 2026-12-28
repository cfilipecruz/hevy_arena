# Hevy Arena

Hevy records your workouts. Arena discovers what kind of gym person you've become.

Independent companion for Hevy. Start with the [roadmap](docs/ROADMAP.md), [delivery snapshot](CURRENT_STATE.md) and [repository map](ARCHITECTURE.md).

## Synthetic walkthrough

Use [local development](#local-development) to install and build first. Apply migrations through 0010 locally. Run `npx wrangler dev --local` and open `/?demo`. Choose one of eight fictional histories. Replay a sample week in Quests, inspect the daily XP and reset the example. Test the [local inbox](docs/reference/SOCIAL_LOCAL.md) in independent browser profiles. Use only fictional profiles for demos. See [private saves](docs/reference/PRIVATE_PROGRESS.md) for opt-in testing.

## Private 24-hour test

The existing app lists read-workout, read-exercise and read-profile. Limit the developer test to workout reads with fresh authorization. Keep public sign-up closed.

With project Node and authenticated Wrangler, run `node scripts/invite.mjs --smoke` for a synthetic production denial and replay check. Run `node scripts/invite.mjs` to create a private one-use Windows shortcut in .tools. Both commands write invitation digests to remote D1 and clear expired digests. Never share the shortcut. It expires in one hour. The invitation is exchanged for a ten-minute browser-bound state. Result fragments are informational. Only an opaque HttpOnly cookie checked against D1 opens a session.

- Store ARENA_TOKEN_KEY as a separate Worker secret containing 32 random bytes encoded in base64. AES-GCM binds each token pair to its session digest. Never replace this key while sessions exist. Store digests of account and workout IDs and workout start times. The local candidate also records a nullable qualifying-set flag. Pending webhook IDs are temporarily encrypted. No notes, exercises or raw responses are retained.
- Browser requests advance the initial history by five records per page. D1 batches update the cursor and deduplicate activity together. A ten-minute cron resumes incomplete history and refreshes expiring grants for up to two sessions per run. Once the history pass finishes, the browser or scheduled job checks for changes. A failed or ambiguous refresh ends the connection to avoid reusing a spent token. Retry via a new invitation.
- Sign-out clears session records. [Optional profile data](docs/reference/PRIVATE_PROGRESS.md) survives expiry and voluntary sign-out. Use Disconnect and erase while connected to remove both, then revoke access in Hevy. Reapply deletions before restoring access from backups. See the [integration review](docs/HEVY_REVIEW.md).

## Signed workout notifications

The webhook endpoint accepts POST requests at `https://hevy-arena.fromfilipecruz.workers.dev/api/webhooks/hevy`. Hevy must send its HMAC-SHA256 signature over the exact request bytes. A valid workout.created event for an active session is queued in D1 before HTTP 200. Only the encrypted workout ID and queue metadata are retained. The Worker requests that workout using the connected account's authorization. Existing session locks, refresh handling and activity uniqueness apply. Disconnect deletes queued work. The ten-minute scheduled job recovers pending deliveries with backoff. Missing workouts are dropped after four 404 responses. This covers creation only.

## Changes and deletions

Migration 0004 adds a per-session cursor and temporary staging rows. After initial sync, the existing ten-minute job or an open browser reads /v1/workouts/events in pages of five. Start at connection time with a five-minute overlap. Each pass records its start time before fetching, keeps the first change per workout in newest-first order and commits the results with the next watermark in one D1 batch. Updates refresh start times and recover missed workouts. Only explicit deleted events remove activity and pending notifications. Failed or malformed pages leave the cursor in place for retry. Disconnect removes staged changes too. This is incremental reconciliation, not a full audit of historical pagination gaps.

Never use production bindings or secrets in previews.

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

Production requires an approved main merge, separately reviewed remote migrations and owner clearance. Never migrate production during branch checks. Use D1 binding DB in Western Europe. Apply local SQL with `npx wrangler d1 migrations apply DB --local`. Store only OAuth state digests.

Use the existing Worker `hevy-arena` at https://hevy-arena.fromfilipecruz.workers.dev. In Settings → Builds → Production connect cfilipecruz/hevy_arena, root /, production main. Pin NODE_VERSION to 24.24.0. Build with `npm run check` and deploy via `npx wrangler deploy` after reviewed release approval. Disable preview branch builds and preview URLs independently. Never bind previews to production D1. Run both test commands before merging. Verify page, health, bindings and the arena-revision meta tag against `git rev-parse --short=12 origin/main`. Local builds omit the tag unless WORKERS_CI_COMMIT_SHA is set.

Keep HEVY_CLIENT_ID as dashboard text and HEVY_CLIENT_SECRET as a runtime secret. Wrangler keeps dashboard variables. Never duplicate either in build variables. For future local authentication enter development values manually in ignored `.dev.vars`. Never use the VITE_ prefix for credentials.

## Validation evidence

During authorized measurement separate sign-in, historical pages, renewal and reconciliation. Record request counts, batch sizes, failures and Worker CPU percentiles against the 10 ms target. Browser latency cannot establish CPU cost. Keep identifiers out of metrics. Renewal can defer the next import page by one scheduled interval. See [release priorities](PLAN.md).
