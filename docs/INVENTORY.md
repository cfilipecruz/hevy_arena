> Historical evidence only. [Product roadmap](ROADMAP.md) governs status and sequencing.

# Arena individual product inventory · 24 December 2026

Baseline is the private evaluation at af70f46, including the open prerequisite branches. Production is still the invitation-only sync pilot. The master specification sections 7–32 and the expansion brief define the scope.

| Area | Evaluation baseline | Work to deliver or validate |
|---|---|---|
| Connection | Working pilot with OAuth, encrypted tokens, import, signed webhook, reconciliation and expiry cleanup | Verify distinct count, live edit/revocation, permissions, notice and CPU on candidate |
| Reveal | Complete for the private snapshot, skip, replay, sparse path, two languages | Test returning live users and more devices |
| Personality | Partial, rolling day evidence | Identity history, meaningful alternatives, training habits |
| Progression | Partial, capped weekly XP, levels and four ranks | Original titles, rank thresholds, unlocks, weekly history |
| Collection | Partial, eight earned icons | Metallic art, locked and secret states, dated evidence, filtering, near misses |
| Missions | Partial, three counters | Context, credit attribution, history, rotation, next week, optional goals |
| Challenges and weekly cards | Approved and missing | Private matched time windows and weekly retrospective, no public exports |
| Rewards and profile | Missing beyond a shelf | Private showcase, titles and profile customization, keep accessibility independent |
| Settings | Partial, language, OS motion and session erasure | Explicit presentation controls and accessible account route |
| Credentials | Approved concept, missing private issuance | Stable server issuance, revocation on correction/erasure. Never invent codes locally. A credential attests Arena issuance only |
| Multiplayer | Conditional | Explicit provider permission and separate user consent before public verification, shared cards, divisions, cooperative or private competition |
| Deferred | Activity feed, marketplace, spendable currency | No activation. Commercial benefits are partnership proposals only |
| Competition | Partial | Owner feedback, bilingual accessibility checks, independent reviewer access, submission materials, release and rollback rehearsal |

## What history means

[Hevy OpenAPI](https://developers.hevy.com/openapi.json) specifies page ≥1 and pageSize ≤10 for GET /v1/workouts. The response has page_count. No start, end or maximum age is specified. Events instead use since and newest-first pagination. Exercise history takes a template ID and optional ISO start_date and end_date. [OAuth scopes](https://developers.hevy.com/authentication) cover workout and exercise history with read-workout. Personal keys and developer registration require Pro. The supplied terms allow approved integrations for Free users. The schema gives no Free vs Pro history guarantee. A subscription comparison and oldest possible OAuth date remain unverified.

An authorized connector pass reached the last page, checked unique IDs and rechecked the first page. A boundary recheck spans over three years. The observed total agrees with the previous OAuth pilot. These are different channels at different times. The pilot has expired and its active D1 history was erased. A fresh consented validation must compare /v1/workouts/count before and after the paged import, unique stored IDs, boundary pages and completed event reconciliation. Repeat if unstable. A matching count cannot establish set fidelity or inaccessible history. Arena imports five rows per request. The candidate pages eligible starts with migration 0009. Live CPU and memory validation are pending. Never label an incomplete snapshot lifetime.

| Evidence | Supported interpretation |
|---|---|
| Authorized qualifying starts | Recorded count, distinct local days, first date, day/hour preferences, weeks, months, years, changes and milestones. Calendar anniversaries require a subsequent qualifying date |
| Start and end timestamps | Potential elapsed duration, total, average and longest after validating missing, reversed, overlapping and suspect intervals. Includes rests and logging gaps. Never treat as active exercise time or reward inflated duration |
| Exercises and sets | API exposes template IDs, set types, reps, weight, duration and distance. No raw fields retained by Arena. Reps, working sets, favourites, exploration and comparable exercise records need reviewed minimal aggregates, replay and deletion support |
| Template metadata | Equipment and muscles need a trustworthy mapping and permitted metadata access. Names cannot prove posture, muscle priority or training conditions. Never sum bodyweight, assisted and external loads indiscriminately |

## Delivery and release

1. Keep four primary destinations. Overview opens identity and progression. Collection leads to rewards. Missions groups goals, self-challenges and weekly cards. Profile contains settings.
2. Build from the existing start-time evidence. Keep one XP ledger, derive weekly records in the browser, and never award bonus points for replay. Use SVG with shared gradients and distinct silhouettes to avoid external assets.
3. Validate corrections, gaps, duplicate days, translated layouts, keyboard use and motion. The prior P99 of 17.833 ms was measured on the existing Worker. Keep new computation off it. No public activation or migration until candidate CPU, consent, deletion, Hevy review and release checks pass.
4. Only after data review, extend to exercise preferences, matched personal records and private credentials. Weekly event variety can use the mission rotation. Keep the individual experience independent of sharing.

## Candidate delivery

| Location | Available for evaluation | Remaining |
|---|---|---|
| Overview → How it works | Recent start counts, identity explanation, strongest attendance times, prior sustained identities, alternatives | Pilot feedback on threshold and humor. One-day identities are excluded from the history, current classification always reflects the latest window |
| Overview → Where my XP came from | Weekly credit ledger and next rank | Last rank is finite. Levels continue |
| Collection | 26 dated rules across six groups, three metal finishes, locked and secret states, sort, filter, detail and showcase | Launch art review. Exercise and load awards remain gated. Exact dates are recalculated after edits. Local clock hour means the earliest eligible start on each day |
| Missions | Three weekly XP slots, pace feedback, archive, preview, optional matching-weekday objective, past-self comparisons and private weekly cards | All histories are derived, including before connection. No claim writes. Additional exercise comparisons, event rotation and approved export remain outstanding |
| Profile | Private showcase, wearable titles, monthly attendance, settings for accents and reduced motion. Language in header, live erasure controls at account section | Pin and title selections last for the current visit. No public visibility or stored showcase preference |
| Release | Synthetic checks and offline evaluation | Live parity, CPU, accessibility audit, privacy, credentials and competition submission remain open |

The calendar uses normalized local day numbers. One pass over those days reconstructs first-earned dates and weekly rollups. A change to an older workout can shift any later award, so the browser rebuilds the journal on a changed snapshot and reuses it during navigation. Identical session polls reuse the portrait. The Worker has no new statistics jobs. Weekly credit amounts are already included in the existing progression formula. Earning a medal, viewing history or selecting a past challenge never adds a second credit.

### Competition review route

Use a synthetic profile. Reveal the identity, open How it works, review the XP breakdown, select a collectible and pin it. Compare completed periods under Missions → Past self, follow a week into its card, then open Profile → Rank rewards. Repeat with an empty profile and reduced motion. Record reviewer feedback and confirm that no page suggests external compensation, athletic certification or public standings. Keep private records out of screenshots.
