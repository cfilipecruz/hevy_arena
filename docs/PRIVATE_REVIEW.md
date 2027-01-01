# Private first-reveal evaluation

The one-time local runner is separate from the production Worker. It uses the same portrait calculator and Journey component. It does not activate the developer OAuth integration, run a migration against production, store a workout file, or subscribe to updates. It is an evaluation of a point-in-time snapshot.

## Safety and verification

- Use project Node 24 and run `node scripts/private-review.mjs --check` to test with synthetic times in Chrome. This checks access denial, removal of the local fragment, delivery, listener shutdown and ending the review. The normal Vite build excludes the local receiver.
- For an authorized private evaluation only, the runner accepts qualifying timestamps through a terminal in raw mode. Do not paste workouts or timestamps into chat, commands or files. It binds a random loopback port, rejects an unexpected Host or Origin, requires a one-use random value and sends a no-store response. The user opens the experience in their default browser. A refresh ends access. The browser keeps the derived portrait in memory for up to 24 hours. End private test clears the display. Close the tab afterwards.
- Classify each workout with positive reps, distance or duration in a supported non-warmup set. Validate completeness, stable pagination, IDs, dates and unknown fields before use. The connected Hevy tool and the OAuth API are distinct sources. Confirm API parity before release.
- The private snapshot uses the device calendar. How it works explains the last 12 active days and the two-thirds threshold. Where my XP came from reconciles each weekly credit. Replay only changes presentation state. No XP or award write exists.

## Release status

Production baseline from 23 December 2026 02:00 UTC through 24 December 17:43 UTC was 652 successful invocations, zero reported errors, CPU P50 1.312 ms, P90 8.941 ms and P99 17.833 ms. These are aggregate measurements of the existing Worker. They do not measure the proposed session query, isolate request types or demonstrate sufficient headroom. The previous pilot had no remaining connections or activity rows at verification.

Keep expansion beyond the sync pilot gated by Hevy permission, privacy review, route-level CPU measurements and a safe migration path. Routine releases within the existing scope follow the [standing release policy](../README.md#routine-production-releases). No new hosting or paid plan is needed for this local review.
