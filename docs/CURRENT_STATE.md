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

fix/welcome-motion on 1f6cd86. git log -1 identifies this checkpoint. src/Experience.tsx, src/Welcome.tsx, src/composition.css and tests/welcome.spec.ts. Mobile test, TypeScript, build and served hashes passed. W4 next reconcile consented owner data under existing local gates. W5 travel candidate needs release review, private feedback, refreshed authorization, isolated D1 and callback, then live CPU and owner sync checks. Current pilot online, candidate gated, migrations to 0019 local only. Preview 4173 is static.
feat/showcase-expiry follows welcome motion. Next verify owner expiry on mobile and refresh preview.
feat/showcase-expiry follows ca44cab. Mobile EN and Portuguese expiry, tsc, build and served assets passed. Next W4 invalidate stale account choices after evidence corrections.
fix/owner-evidence-refresh on 77cfed2. Player, Experience and showcase share eligibility. Mobile fixture, TypeScript, build and served hashes passed. Next W4 handle consent expiry during an open profile session. Restricted travel release still gated.
fix/private-consent-deadline follows 0b03bbf. useRetention.ts, PrivatePreferences and OwnerShowcase passed both Chrome deadline cases, tsc, build and served hashes. Next W4 owner profile consent withdrawal across tabs. W5 private environment pending review.
fix/owner-consent-tabs follows 0e05d16. src/profileChanges.ts posts null invalidations only. Mobile and concurrent-tab checks, tsc, build and preview hashes passed. Next W5 isolated deployment safeguards and W4 session switch enforcement. Pilot remains restricted.
