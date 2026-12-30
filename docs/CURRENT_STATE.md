# Implementation baseline · 29 December 2026

The cumulative submission candidate extends upstream main. The [inventory](ROADMAP.md) retains feature acceptance criteria and prior evidence. Candidate checks do not establish deployment.

| Classification | Evidence and limits |
|---|---|
| Implemented and production-validated | Restricted pilot import, creation and deletion events and expiry per pilot records. |
| Implemented but awaiting live validation | Token refresh, scheduled event reconciliation, edits, eligibility, private progression, medal replay, weekly events, historical comparisons and bilingual onboarding. |
| Partially implemented | Session identity and private vault, time-based discoveries, automatic goals, card archive, visit-only customization, local Friends and seasonal stamps. |
| Missing | Durable reconnect entitlements, saved quests, persistent feedback, individual division rollover, moderated feed and coin transactions. |
| Implemented but authorization-gated | Local D1 inbox and cooperative rounds, owner credentials and private medal evidence. |
| Externally dependent | Exercise processing, public verification, sharing, linked social scoring, rankings, provider discovery, partner benefits and independent judge access. |

## Historical sync

The candidate retries contradictory pagination and premature empty pages without advancing the import cursor. Synthetic connector tests cover retry, resumption and both empty-history conventions. Count parity still requires a stable provider snapshot.

Before substantial gameplay work, verify authorized OAuth and D1, signed delivery, reconciliation and counts, including long histories and supported account tiers. Measure route CPU and quotas. Confirm notice publication, scopes, erasure, rollback and reviewed migration clearance before live changes. Production remains restricted.

## Resume

test/isolated-travel-worker on c220ab5. Run project Node 24 scripts/check-travel.mjs after building the client. This runs Wrangler dry packaging and local Miniflare only. Next W4 bind owner mutations to session continuity for cross-tab account replacement. W5 requires approved release review, private access over assets and API, separate authorized TRAVEL_DB, existing approved provider callback and webhook, reviewed rollback and CPU sampling. No remote activation. Candidate restricted. Local static preview 4173.
