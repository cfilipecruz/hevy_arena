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

feat/restricted-owner-bindings on bcf64a8. git log -1 identifies the checkpoint. worker/travel.ts and scripts/travel-owner.sql are inactive. Reviewed candidate requires TRAVEL_DB only, owner digest binding and a separately provisioned enabled row in isolated storage after migrations 0001–0019. Never apply the marker to the pilot. Restrict static assets and API at the edge, omit public previews and request logging, use the authorized origin only. Verify consent, D1 isolation, signed webhook, cron CPU, real receipt flow, revoke and reviewed rollback before release. Pilot unchanged. Next W5 isolated D1 rehearsal with the candidate entry, then W4 enforce owner session continuity across account changes.
