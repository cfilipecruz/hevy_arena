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

chore/travel-storage-isolation follows 243f050. The authorized isolated D1 was created and checked against the pilot inventory. It is empty and unbound. The pilot returned 200 and matched upstream main. Pilot history exists, but visit, certificate and profile tables are absent. The candidate worker needs TRAVEL_DB, worker-first private assets, approved Access signing key, audience, issuer and subject, owner pin and provider app bindings. OAuth secret and encryption key names were present on the pilot. Client ID needs confirmation in dashboard variables. No sensitive values were read back into reports.

Priority W5 reviewed isolated release, private origin/callback and provider approval, migration review and signed event routing before real mobile access. W1–W4 stay gated on real connected data. The local Worker on localhost:8787 is for existing samples and local-only manual or inbox interactions. See Git log -1 for this checkpoint.

430 registered requirements including delivery and validation. Complete 200, Partial 103, Missing 39, Unverified 27, Externally Blocked 61.
