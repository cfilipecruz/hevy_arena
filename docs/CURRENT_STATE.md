# Implementation baseline · 29 December 2026

The cumulative submission candidate extends upstream main. The [inventory](ROADMAP.md) retains feature acceptance criteria and prior evidence. Candidate checks do not establish deployment.

| Classification | Evidence and limits |
|---|---|
| Implemented and production-validated | Restricted pilot import, creation and deletion events and expiry per pilot records. |
| Implemented but awaiting live validation | Token refresh, scheduled event reconciliation, edits, eligibility, private progression, medal replay, weekly events, historical comparisons and bilingual onboarding. |
| Partially implemented | Session identity and private vault, time-based discoveries, automatic goals, card archive, visit-only customization, local Friends and seasonal stamps. |
| Missing | Durable reconnect entitlements, long-history award processing beyond 4,096 eligible starts, saved quests, persistent feedback, individual division rollover, moderated feed and coin transactions. |
| Implemented but authorization-gated | Local D1 inbox and cooperative rounds, owner credentials and private medal evidence. |
| Externally dependent | Exercise processing, public verification, sharing, linked social scoring, rankings, provider discovery, partner benefits and independent judge access. |

## Historical sync

The candidate retries contradictory pagination and premature empty pages without advancing the import cursor. Synthetic connector tests cover retry, resumption and both empty-history conventions. Count parity still requires a stable provider snapshot.

Before substantial gameplay work, verify authorized OAuth and D1, signed delivery, reconciliation and counts, including long histories and supported account tiers. Measure route CPU and quotas. Confirm notice publication, scopes, erasure, rollback and reviewed migration clearance before live changes. Production remains restricted.

## Earlier checkpoint

Base cfd6be2 on fix/history-pagination. Register on docs/acceptance-register. 1.01 reconciled. All open IDs remain in ROADMAP.md. Next 2.11–12, prevent failed event reads exposing stale eligibility in worker/reconcile.ts and worker/auth.ts. Run tests/auth.test.ts with the bundled Node 24 and Vitest threads. Default forks hit EPERM. Prior 33 passed. Live dependencies above still apply.

## Resume

Base 471dc4c, fix/reconciliation-retry. worker/{auth,connection,reconcile}.ts and tests/auth.test.ts. TypeScript and 34 connector tests passed with threads. Next 2.13, stable count checking. Remaining unchecked register items and live dependencies apply.
