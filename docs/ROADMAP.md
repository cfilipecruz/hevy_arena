# Hevy Arena · authoritative product roadmap

Hevy records your workouts. Arena discovers what kind of gym person you've become.

Personality creates curiosity. Progression creates commitment. Rewards encourage return. Night Press stays mobile first, private by default, bilingual and free to operate. This file supersedes earlier scope lists and schedules. Other documents are implementation notes or dated evidence. Update the relevant rows with every change. Completed means implemented and checked in the candidate. Production is still the invitation-only sync pilot.

## Integrated candidate · 25 December

Use the cumulative branch with all prerequisite commits. Production remains the read-only pilot. Run local D1 migrations through 0007 for the [shared inbox](SOCIAL_LOCAL.md) and [private credentials](VAULT.md). The [five destinations](NAVIGATION.md) keep demo controls off live views. Retain the roadmap below for remaining releases. No public activation, commercial integration, cross-account workout scoring, competitions or public verification is authorized.

## Implementation sequence · 29 December

The full inventory is in scope. Start with sync and durable account state, then progression and credentials, discoveries and quests, weekly stories, customization, social play, seasons, community and economy. Review security, privacy and production evidence before deployment and submission preparation. Keep manual exchanges separate from local inbox testing. Preserve existing visual direction.

The local candidate supports manual invitations and cooperative replies, season reward inspection, weekly tracking, historical races, profile customization and rank selection. Browser preferences persist locally. Account customization lasts for the session. Shared inbox testing stays on the local Worker. Competitive divisions and comparisons between accounts await authorization and scoring infrastructure.

## Phase 2 · Production and submission

Validate historical import, live updates, reconciliation, exercise eligibility, progression calculations and production persistence. Confirm Hevy scopes, publish the privacy notice and submit the [review request](HEVY_REVIEW.md). With permission, verify real workout counts, synchronization, edits, deletion, revocation and erasure. Check security, isolation, CPU and quotas. Review migrations, rollback and deployment before release. Validate both languages, narrow screens, keyboard and reduced motion. Rehearse judge access with separate accounts and prepare an accurate synthetic walkthrough. Target 15 January 2027. [Rules](https://www.hevyapp.com/labs/rules/) close entries 17 January 2027 at 07:59 UTC. Confirm working access before claiming eligibility.

## Conditional implementation

Preserve interactive discoveries, intelligent training observations, advanced personalized quests, richer historical challenges, competitive seasons, social competition, interactive weekly stories and expanded rewards. Prioritize richer private evidence and credentials, then authorized friends, private challenges, teams and community. Require written Hevy approval and participant consent for each shared audience. Keep the submission individual.

See [current state](CURRENT_STATE.md) for validation status. Preserve the inventory criteria below and extend them with these requirements.

- Persist timezone, accessibility, onboarding, notification and privacy choices across sessions. Connected views require actual account data. Keep fiction explicitly labeled.
- Record discovery evidence, feedback and repeat suppression. Persist selected missions, difficulty, deadlines, day details, saved objectives and rematches. Include stories and reward history.
- Issue one active unpredictable credential per account, family and stage with rarity, rule version, earned and issued dates. Revoke on loss, issue a fresh code on restoration and erase on deletion. Require publication consent and approval for anonymous lookup, downloads for sharing and QR links.
- Validate equipped inventory, ordered showcases and seasonal cosmetics on the server. Track private divisions, capped scores, ties, disputes, inactivity, rollover and trophies independently of XP.
- Require audience controls, reporting, moderation, blocking and deletion for feeds. Keep the idempotent cosmetic ledger and shop disabled pending review. Preserve Pro, sponsored, gym and supplement opportunities pending agreements.

## Collector edition

The collection has 75 discoverable cards. Ten families each have four stages and 65 are standalone, including 13 visible mysteries. A separate [owner vault](VAULT.md) evaluates undisclosed rules. There are no placeholders for them in the album. See [eligibility and review notes](ALBUM.md) for rule semantics, the test matrix and remaining validation.

## Discovery

The direct route exposes all tabs. Guided visitors get one optional suggestion at a time after the first pin, XP and weekly goal. Cards require an active week for a suggestion. Past self needs two comparable blocks. All four quest sections remain visible to guided visitors. Profile settings can override the default guidance for this browser. Samples and private use track explored feature names separately. Only fictional samples remember selected titles and showcase IDs on this device. Replaying the reveal is explicit.

## Past self

Compare the last completed block against the previous block or one starting 13, 26 or 52 weeks earlier. Count each week once, even if it includes multiple visits. An empty earlier block cannot count as a win. The comparison shows the identity at each block’s last active day, XP and new pins. Choose a marked week to visit its card. The In sync seal always compares four closed weeks with the four directly before them, independently of the selected view. It requires activity in the closing week and gives no extra XP.

## Inventory

P0 = competition critical, P1 = individual depth, P2 = conditional expansion, P3 = long term. S = contained component, M = multi-view or data rule, L = lifecycle across systems, XL = new service or trust boundary. Tests listed are evidence already obtained. A dash means untested. Pilot means developer-only read-workout access with disclosure. Shared means written Hevy authorization and separate participant opt-in. See [technical findings](INVENTORY.md) for API limits.

| Feature and purpose | Status | Priority / effort | Dependencies | Permission | Acceptance criteria | Tests | Remaining limitation |
|---|---|---|---|---|---|---|---|
| OAuth, history, webhooks, edits and erasure | In progress | P0 L | Worker, D1, migration 0005 | Pilot | No duplicates, stable unique count equals provider count, edits and deletes replay, revocation erases | Live import, creation, deletion and expiry, synthetic rollback and invalid page retries | Validate live edits, revocation, CPU and count |
| Eligibility and safety | In progress | P0 M | Qualifying sets | Pilot | Missing evidence holds awards, warmups excluded, weekly cap, private corrections | Unit and connector | OAuth parity and live long-history resource use |
| Onboarding and reveal | Completed | P0 M | Local day evidence | Pilot | Skip, replay, sparse path and translated evidence | Browser | Single-device snapshot |
| Evolving personality | Completed | P0 M | Latest 12 active days | Pilot | Explain matches, alternatives and sustained prior identities | Unit and browser | Time-based only |
| Permanent XP, levels and humorous ranks | Completed | P0 M | Distinct days | Pilot | Credits reconcile, no spending, rank titles and next threshold | Unit and replay | Rebuilt from available history |
| Progression ledger | Completed | P1 M | Weekly journal | Pilot | Audit day, points, cumulative XP, level and rank changes | Unit, replay | Limited to eligible starts |
| Bronze, Silver, Gold, Legendary and mystery collectibles | Completed | P0 M | Dated rules | Pilot | 105 discoverable stage records, locked states, details, filter, pin and replay | Unit and browser | Exercise rules excluded |
| Weekly missions | Completed | P0 M | Prior four weeks | Pilot | Feature one goal and group timing, XP and expandable milestones with the calendar | Browser and replay | Limited rotations |
| Historical self-challenge | Completed | P1 M | Four or more completed weeks | Pilot | Compare equal 2, 4 or 8 week periods and open source cards. A four-week match stamps the last active closing week | Unit and browser | Consistency only |
| Weekly themed solo events | Completed | P1 M | Week boundaries | Pilot | Current, history, preview and capped cosmetic rewards | Unit replay and correction | Active-week archive only |
| Weekly cards | Completed | P1 M | Journal | Pilot | Browse active weeks, XP, identities and earned medals | Browser | No export |
| Lifetime milestones and private profile | Completed | P1 M | Local calendar | Pilot | First day, anniversary, monthly chart, selected title and three featured medals | Unit and browser | Private display choices last one visit |
| Home and Profile review | In review | P1 M | Synthetic examples | Weekly action, personal season summary, lifetime rank, alias, reward inventory and three editable slots | Browser layouts in en and pt-PT | Sample aliases persist per example. Account aliases stay in memory. Seasons opens through Profile |
| Account, privacy and accessibility | In progress | P0 L | Consent and release review | Owner + Hevy | Settings always available, deletion verified, WCAG 2.2 AA audit | Browser, keyboard, motion | Full assistive technology audit pending |
| Additional language packs | Approved and pending | P1 M | Translation keys | Owner review | Key parity, plurals, dates and layout verified per locale | EN and pt-PT | No further locale selected |
| Private certificates, stickers and reactions | Completed | P1 M | Earned medals and weekly cards | Pilot | Private display, no claim of performance certification or outbound data | Browser incl. revisit | Private display only. Reactions last one visit |
| Special themes, seasonal collectibles and custom challenges | In progress | P1 M | Event journal and profile | Pilot | Earn and equip cosmetics, choose comparison settings, preserve accessibility | Browser, seasonal stamp and period selector | Warm accent available. More themes and configurable objectives pending |
| Exercise discovery, favourites, duration, volume and comparable records | Awaiting external authorization | P1 L | Minimal aggregates, reliable metadata | Hevy + owner | Correct variants, separate elapsed time from effort, exclude suspect logs, erase on correction | Schema inspection | No richer data stored |
| Issuance and private verification | Implemented locally, release gated | P1 L | Durable receipt and lifecycle | Hevy + owner | Unique code, issuer, recipient, date, status, revoke and erase | Owner isolation, replay, correction and revocation | Session-bound credentials only |
| Public verification, optional QR and card exports | Awaiting external authorization | P2 XL | Registry and visibility | Shared + public approval | Minimal lookup, expiry, unpublish and revoke, issuance only | — | Disabled |
| Local friends and high-five chains | Candidate | P1 M | Browser identity | Independent | Device-local requests, contacts, blocking, manual replies, groups of up to six invitees and rematches | Browser and unit | Manual exchange offline. Local D1 inbox and cooperative rounds in [network test](SOCIAL_LOCAL.md) |
| Hevy-linked friends and private discovery | Awaiting external authorization | P2 L | Identity and privacy policy | Shared | Single-use invitation link or code, expiry, accept, decline, remove, block and hide profile | — | No shared graph |
| Private duels and groups | Awaiting external authorization | P2 XL | Friends, scoring, moderation | Shared | Select objective, duration and participants, show rules, progress, time left, results, trophies, titles, history and rematch | — | No shared scores |
| Cooperative teams | Awaiting external authorization | P2 L | Group membership | Shared | Private invitations, shared goal, capped contributions, collective celebration and awards, withdrawal | — | No aggregation |
| Gym divisions and friends rankings | Awaiting external authorization | P2 XL | Fair score and disputes | Shared | Weekly standings, ties, promotion, demotion, season rollover and trophies independent of permanent levels | — | No season backend |
| Global ranking | Awaiting external authorization | P2 XL | League safety and moderation | Explicit global permission | Opt-in audience, pseudonym, abuse review, removal and deletion | — | No public scores |
| Community events | Awaiting external authorization | P2 XL | Team and event systems | Explicit aggregation permission | Reusable individual and cooperative editions, limited collectibles, archive and preview | — | Solo scope only |
| Social achievements | Awaiting external authorization | P2 M | Consented participation | Shared | Friendship, rivalry, rematch and team humor, revocable evidence, no spam rewards | — | No relationship evidence |
| Feed and further community or competition formats | Postponed | P3 XL | Moderation, demand | Shared + owner | Safety review, moderation, visibility and exit controls | — | Outside competition |
| Arena Coins and reward marketplace | Postponed | P3 XL | Justification and economy review | Owner | Separate from XP, clear value and anti-abuse before activation | — | No currency or shop |
| External rewards | Future partnership opportunity | P3 XL | Proposal in Hevy review only | Signed partners + owner | Written eligibility, fulfillment and support before any in-app mention | — | No offers |

## Illustrated first visit

See the [design review and heuristic walkthrough](UX_REVIEW.md). Illustrated pins supersede the earlier realistic coin treatment. Home now leads with the current identity and a weekly action. Guided visitors discover points, the first pin and a weekly goal. Direct entry and replay remain available. Day Shift covers qualifying starts from 09:00 inclusive to 18:00 exclusive. Use the same rule for present and historical identities. Assess the broader window and previous award changes in the owner pilot before rollout.

## Performance checkpoint

In the 24 hours ending 24 December 2026 at 23:20 UTC, the existing production Worker recorded 145 requests, zero errors and aggregate CPU times of 3.096 ms at P50, 5.355 ms at P90 and 9.073 ms at P99. The remaining margin to a 10 ms target is small. This sample does not isolate authentication or history sync and does not include this candidate. Keep the new routes gated until platform measurements, including a long-history audit, are available.

## Candidate walkthrough

Use the fictional example from the landing page. On Home open XP history and switch to level changes. In Quests open Events to see the current edition, next week or a past active week. Four modes rotate on a fixed Monday calendar. First-time participants and users without a feasible weekday match can qualify with one day. The pause event needs two logged days separated by at least two calendar days. Weekday matches use the preceding four weeks. No event adds XP. Completed events place a sticker on that week's Arena card. Reactions stay in memory. Profile → Seasons awards a stamp for three different designs in one calendar quarter, assigned by week start. Like the medals, historical editions are reconstructed from available data and can change after corrections. Medals → earned medal → Achievement certificate shows an unverified personal keepsake. There is no public receipt.

## Navigation and release contract

Home opens personality evidence and progression. Medals owns collectibles. Quests connects weekly objectives, past self, cards, events and team invitations. Friends has a private inbox and cooperative actions. Profile owns titles, settings, private verification and account controls. Hide unavailable actions. The separate [Friends view](FRIENDS.md) handles manual exchanges. [Local cooperative play](SOCIAL_LOCAL.md) supports requests, invites, privacy controls, rounds and rematches. Verified social identity, shared scores and standings require additional authorization. Keep public credential lookup separate and opt-in.

Every batch requires a dedicated branch, conventional commits, verified push, synthetic tests and responsive review. Keep personal data, tokens, private URLs and screenshots out of Git. Reconcile history before scoring, never double-pay, never reward weight or unbounded frequency. Social scoring starts with one credit per eligible day up to three per week, equal ties, no strength metric and no penalty to lifetime XP. Simulate before adoption. Confirm actual CPU per route, included quotas, deletion, reviewed migration, rollback and deployed revision before calling a release complete.

## Acceptance register

This register governs completion. Earlier “Completed” entries describe candidate checks only. V means verified within the stated scope, L production validated, T implemented awaiting live validation, P partial or coverage unverified, M missing, G implemented behind authorization and E external dependency. Only checked entries pass all applicable criteria.

Each product entry requires real controls and API integration, durable isolated state, authentication, input and ownership validation, loading, empty, success and failure handling, en and pt-PT, responsive accessible interaction, automated coverage, correction replay and deletion. Validate connected behavior separately from demo. Preserve all inventory conditions.

### 1 Scope

- [x] 1.01 V inventory reconciliation
- [ ] 1.02 P preserve prior acceptance and dependencies
- [ ] 1.03 P classify evidence
- [ ] 1.04 P reuse candidate
- [ ] 1.05 P update both records per group

### 2 Connector

2.02–03 A renewal can spend and install credentials only under the same live lease. The next claimant erases an interrupted spent grant. An abandoned renewal cannot present a connected state. Test the live callback and refresh cycle with the owner after approval.

2.22, 15.23–24, 16.19 All twelve migrations applied to an isolated local Wrangler D1. SQLite upgrade and failed-delete recovery preserve the other account, pending work and unknown eligibility. Follow the [recovery procedure](D1_RECOVERY.md) for a reviewed release. Cloud recovery remains outstanding.

2.11, 2.13 Import audit checks the provider count again after the final change page and updates the watermark only on parity. Unavailable totals keep staged edits pending. A truncated page restarts the pending pass. Live tests must confirm the count endpoint, rolling windows, quota and ID parity.

5.17, 5.19 The optional local QR encodes only the synthetic guest page reference. A local link can also be copied or entered manually. Keep all sharing of real accounts disabled. Test on-device scanning after clearance.

5.16, 5.20–26, 5.30–32, 5.39 Migration 0012 is local only. ARENA_LOCAL_INSPECTION=synthetic-only, localhost:3000 and a seeded fixture owner are all required. Publication is per credential. A separate reference allows anonymous lookup. Recheck settled history before returning minimal award details. Withdraw during pending sync. Actual publication, external distribution and real profiles require written approval.

5.09, 5.27 The local candidate reconciles active credentials after a complete provider pass. Staged pages cannot retract eligibility. Later restoration requires a fresh opt-in code. Live capacity and edit validation remain open.

5.02, 5.11, 5.13 Local-only receipt retention requires explicit per-code approval. Migration 0011 reattaches eligible stages to the same owner after reconnect. Revalidate each use. Keep the existing pilot disclosure and erasure model in force until new terms are approved.

5.12, 5.15, 5.18 Private code copy and file download use the original receipt. Each download revalidates the code without issuing another one. Owner-only text files are snapshots with the current connection deadline. Public sharing remains closed.

2.16 Connected views use the pinned receipt calendar after the first private audit. DST, repeated hours, Monday rollover and cross-device timezone checks pass locally. Travel and production CPU checks remain open.

2.20–22 Provider event denial (401 or 403) removes the session, staged corrections and linked opt-in settings. Erasure and cleanup check for the profile table even when new consents are disabled. Validate with the authorized D1 pilot.

2.23–24 Connected and owner-review views require evidence as an explicit input. Only the demo component selects sample workouts. Browser checks cover incomplete, failed, empty, expired and populated connections plus deliberate demo entry.

2.02 Refresh checks the provider owner when supplied and closes conflicting grants before any history access. Live renewal remains gated.

2.18–19 Queued webhook reads hold completion. The bilingual client honors provider backoff and distinguishes deletion failure from transient sync failure. Live recovery and accessibility review pending.

2.17 Local migration 0010 and ARENA_LOCAL_PROFILES=1 support an explicit 30-day language and tips copy on localhost:3000 only. Pilot retention remains 24 hours. Review notice, consent, cleanup, erasure and reconnect handling before considering a live change.

2.05 Migration 0009 removes the 4,096-start cutoff locally. Profile and receipt reads reject revisions changed during pagination. Measure CPU, memory and D1 usage before clearance.

2.13 Local migration 0008 and ARENA_IMPORT_AUDIT=1 stage distinct workouts, compare opening and closing totals, retry mismatches and require event replay. Keep disabled until scope and resource review. Count equality alone cannot prove identical IDs.

2.11–12 Failed first reads now keep the event pass pending during backoff. Live disruption testing remains open.

- [ ] 2.01 P OAuth
- [ ] 2.02 P renewal
- [ ] 2.03 P secure session
- [ ] 2.04 P full import
- [ ] 2.05 P long histories
- [ ] 2.06 P signed webhooks
- [ ] 2.07 P scheduled replay
- [ ] 2.08 P creation
- [ ] 2.09 P edits
- [ ] 2.10 P deletes
- [ ] 2.11 P interrupted import
- [ ] 2.12 P provider failures
- [ ] 2.13 P import and replay count parity behind the local audit gate, provider validation outstanding
- [ ] 2.14 E Free coverage
- [ ] 2.15 E Pro coverage
- [ ] 2.16 P timezone
- [ ] 2.17 G local opt-in account identity across session expiry. Production retention and reconnection review pending
- [ ] 2.18 P status
- [ ] 2.19 P understandable errors
- [ ] 2.20 P revocation
- [ ] 2.21 P disconnect
- [ ] 2.22 P erasure
- [ ] 2.23 P connected sample isolation
- [ ] 2.24 P explicit demo

### 3 Discovery

- [ ] 3.01 P current personality
- [ ] 3.02 P historical personalities
- [ ] 3.03 P primary traits
- [ ] 3.04 P secondary traits
- [ ] 3.05 P transitions
- [ ] 3.06 P frequency
- [ ] 3.07 P consistency
- [ ] 3.08 P preferred weekdays
- [ ] 3.09 P times
- [ ] 3.10 E favourites
- [ ] 3.11 E variety
- [ ] 3.12 E progression
- [ ] 3.13 E stagnation
- [ ] 3.14 E comparable records
- [ ] 3.15 E duration
- [ ] 3.16 E volume
- [ ] 3.17 E exercise patterns
- [ ] 3.18 P period comparisons
- [ ] 3.19 P unusual observations
- [ ] 3.20 P milestones
- [ ] 3.21 P comebacks
- [ ] 3.22 P evidence thresholds
- [ ] 3.23 E variant matching
- [ ] 3.24 P comparison windows
- [ ] 3.25 P factual deterministic humor
- [ ] 3.26 P avoid causal and health claims
- [ ] 3.27 P reveal
- [ ] 3.28 P inspect evidence
- [ ] 3.29 M feedback
- [ ] 3.30 P related links
- [ ] 3.31 P repeat suppression

### 4 Medals

- [ ] 4.01 P art
- [ ] 4.02 P rarity colors
- [ ] 4.03 P animation
- [ ] 4.04 P Bronze
- [ ] 4.05 P Silver
- [ ] 4.06 P Gold
- [ ] 4.07 P Legendary
- [ ] 4.08 P mysteries
- [ ] 4.09 G undisclosed server awards
- [ ] 4.10 P historical eligibility
- [ ] 4.11 P progress
- [ ] 4.12 P dates
- [ ] 4.13 P requirements
- [ ] 4.14 P evidence
- [ ] 4.15 P filters
- [ ] 4.16 P search
- [ ] 4.17 P upcoming awards
- [ ] 4.18 P reveals
- [ ] 4.19 P history
- [ ] 4.20 P showcase
- [ ] 4.21 P correction replay
- [ ] 4.22 P deletion replay
- [ ] 4.23 P rule secrecy
- [ ] 4.24 P settled evidence

### 5 Registry

- [ ] 5.01 G secure unique codes
- [ ] 5.02 P account binding
- [ ] 5.03 G family
- [ ] 5.04 G stage
- [ ] 5.05 P rarity
- [ ] 5.06 P version
- [ ] 5.07 G earned date
- [ ] 5.08 G issuance date
- [ ] 5.09 G status
- [ ] 5.10 P deduplicate refresh
- [ ] 5.11 G owner consent, stage uniqueness, reauthorization restore and eligibility replay in local candidate
- [ ] 5.12 P download deduplication
- [ ] 5.13 P durable registry
- [ ] 5.14 P private generation
- [ ] 5.15 G private en and pt-PT text download after a fresh owner verification
- [ ] 5.16 G verification URL
- [ ] 5.17 G optional offline QR, available only for a separately authorized local fixture reference
- [ ] 5.18 G private clipboard action with manual fallback
- [ ] 5.19 E share
- [ ] 5.20 G anonymous page
- [ ] 5.21 G manual lookup
- [ ] 5.22 G valid
- [ ] 5.23 G revoked
- [ ] 5.24 G unpublished
- [ ] 5.25 G unknown
- [ ] 5.26 G publication consent
- [ ] 5.27 G revoke on correction
- [ ] 5.28 P ownership
- [ ] 5.29 P entitlement
- [ ] 5.30 G public alias
- [ ] 5.31 G public illustration and award metadata
- [ ] 5.32 G issuer and validity
- [ ] 5.33 E public profile match
- [ ] 5.34 P privacy minimization
- [ ] 5.35 P issuance disclaimer
- [ ] 5.36 P prevent transfer
- [ ] 5.37 P fresh issuance after restoration
- [ ] 5.38 P erasure
- [ ] 5.39 G withdrawal
- [ ] 5.40 P enumeration defense
- [ ] 5.41 P tamper resistance
- [ ] 5.42 P rate limits
- [ ] 5.43 P fictional demo labeling

### 6 Lifetime

- [ ] 6.01 P permanent XP
- [ ] 6.02 P levels
- [ ] 6.03 P humorous ranks
- [ ] 6.04 P equip titles
- [ ] 6.05 P ledger
- [ ] 6.06 P weekly breakdown
- [ ] 6.07 P historical levels
- [ ] 6.08 P rank requirements
- [ ] 6.09 P next rewards
- [ ] 6.10 P level up
- [ ] 6.11 P rank up
- [ ] 6.12 P caps and balance
- [ ] 6.13 P season independence
- [ ] 6.14 P splitting and unsafe incentive prevention
- [ ] 6.15 P correction of XP and entitlements

### 7 Quests

- [ ] 7.01 P personalized weeks
- [ ] 7.02 P available
- [ ] 7.03 M accepted
- [ ] 7.04 P active
- [ ] 7.05 P completed
- [ ] 7.06 M selection
- [ ] 7.07 M difficulty
- [ ] 7.08 M personal objectives
- [ ] 7.09 P past self
- [ ] 7.10 P matched periods
- [ ] 7.11 E exercise challenges
- [ ] 7.12 P deadlines
- [ ] 7.13 P progress
- [ ] 7.14 P completion
- [ ] 7.15 P rewards
- [ ] 7.16 P history
- [ ] 7.17 M saved goals
- [ ] 7.18 M solo rematches
- [ ] 7.19 P calendar
- [ ] 7.20 P day detail
- [ ] 7.21 P rest and inactivity
- [ ] 7.22 P feasible safe goals from evidence and preferences

### 8 Cards and events

- [ ] 8.01 P weekly illustrations
- [ ] 8.02 P contextual humor
- [ ] 8.03 P achievements
- [ ] 8.04 P discoveries
- [ ] 8.05 M stories
- [ ] 8.06 P milestones
- [ ] 8.07 P progression
- [ ] 8.08 P archive
- [ ] 8.09 E image export
- [ ] 8.10 E external sharing
- [ ] 8.11 P rotating events
- [ ] 8.12 P previews
- [ ] 8.13 P history
- [ ] 8.14 P stickers
- [ ] 8.15 P reactions
- [ ] 8.16 P exclusive rewards
- [ ] 8.17 P private defaults

### 9 Seasons

- [ ] 9.01 P identities
- [ ] 9.02 P dates
- [ ] 9.03 P objectives
- [ ] 9.04 M points
- [ ] 9.05 M divisions
- [ ] 9.06 M placement
- [ ] 9.07 M promotion
- [ ] 9.08 M demotion
- [ ] 9.09 M inactivity
- [ ] 9.10 M returns
- [ ] 9.11 M capped participation
- [ ] 9.12 P collectibles
- [ ] 9.13 P titles
- [ ] 9.14 P cosmetics
- [ ] 9.15 M trophies
- [ ] 9.16 M standings history
- [ ] 9.17 P prior summaries
- [ ] 9.18 P rollover
- [ ] 9.19 E friends standings
- [ ] 9.20 E global standings
- [ ] 9.21 E community events
- [ ] 9.22 P lifetime separation
- [ ] 9.23 M ties
- [ ] 9.24 P corrections
- [ ] 9.25 M disputes
- [ ] 9.26 M abuse controls
- [ ] 9.27 P solo participation
- [ ] 9.28 P exclude fictional competitors

### 10 Friends

- [ ] 10.01 P unique identities
- [ ] 10.02 P aliases
- [ ] 10.03 E profile pictures
- [ ] 10.04 P invite links
- [ ] 10.05 P codes
- [ ] 10.06 P expiration
- [ ] 10.07 P accept
- [ ] 10.08 P reject
- [ ] 10.09 P pending
- [ ] 10.10 P contacts
- [ ] 10.11 P removal
- [ ] 10.12 P block
- [ ] 10.13 P visibility
- [ ] 10.14 P invitation history
- [ ] 10.15 P interaction history
- [ ] 10.16 P private challenge
- [ ] 10.17 M duel
- [ ] 10.18 P group
- [ ] 10.19 P cooperative teams
- [ ] 10.20 P high-five relay
- [ ] 10.21 P shared goals
- [ ] 10.22 P results
- [ ] 10.23 P rematch
- [ ] 10.24 M social medals
- [ ] 10.25 M team trophies
- [ ] 10.26 M notifications
- [ ] 10.27 G inbox
- [ ] 10.28 P manual exchange
- [ ] 10.29 P choose objective
- [ ] 10.30 P participants
- [ ] 10.31 M duration
- [ ] 10.32 P rules
- [ ] 10.33 P consent
- [ ] 10.34 P membership
- [ ] 10.35 P withdrawal
- [ ] 10.36 P abuse prevention
- [ ] 10.37 E authorized provider discovery only

### 11 Profile

- [ ] 11.01 P avatar
- [ ] 11.02 P alias
- [ ] 11.03 P personality
- [ ] 11.04 P rank and level
- [ ] 11.05 P title
- [ ] 11.06 P three slots
- [ ] 11.07 P replace
- [ ] 11.08 P remove
- [ ] 11.09 P order
- [ ] 11.10 P inventory
- [ ] 11.11 P earned and locked
- [ ] 11.12 P requirements
- [ ] 11.13 P stickers
- [ ] 11.14 P animated collectibles
- [ ] 11.15 P themes
- [ ] 11.16 P seasonal cosmetics
- [ ] 11.17 P customization
- [ ] 11.18 P milestones
- [ ] 11.19 P personality timeline
- [ ] 11.20 P activity history
- [ ] 11.21 E public visibility
- [ ] 11.22 M server equip validation
- [ ] 11.23 P cross-device persistence for language and guidance in local connected settings. Inventory and appearance pending
- [ ] 11.24 P invalidate revoked items

### 12 Community and economy

- [ ] 12.01 M optional feed
- [ ] 12.02 M audience
- [ ] 12.03 M reporting
- [ ] 12.04 P blocking
- [ ] 12.05 M moderation
- [ ] 12.06 M post deletion
- [ ] 12.07 M community events
- [ ] 12.08 M coins
- [ ] 12.09 M marketplace
- [ ] 12.10 M cosmetic redemption
- [ ] 12.11 M transactions
- [ ] 12.12 P reward history
- [ ] 12.13 M independent idempotent ledger
- [ ] 12.14 M ownership
- [ ] 12.15 P no real money
- [ ] 12.16 P default off pending review
- [ ] 12.17 E Pro partnerships
- [ ] 12.18 E sponsorships
- [ ] 12.19 E gym discounts
- [ ] 12.20 E supplement discounts
- [ ] 12.21 E external benefits

### 13 Guidance and settings

- [ ] 13.01 P novice
- [ ] 13.02 P experienced
- [ ] 13.03 P skip
- [ ] 13.04 P replay
- [ ] 13.05 P gradual discovery
- [ ] 13.06 P first personality
- [ ] 13.07 P first medal
- [ ] 13.08 P first XP
- [ ] 13.09 P first level
- [ ] 13.10 P first quest
- [ ] 13.11 P reward discovery
- [ ] 13.12 P sparse guidance
- [ ] 13.13 P language
- [ ] 13.14 P appearance
- [ ] 13.15 P motion
- [ ] 13.16 P accessibility
- [ ] 13.17 P personalization
- [ ] 13.18 M notifications
- [ ] 13.19 P timezone
- [ ] 13.20 P privacy
- [ ] 13.21 P visibility
- [ ] 13.22 P social consent
- [ ] 13.23 M publication
- [ ] 13.24 P connection
- [ ] 13.25 P sync
- [ ] 13.26 P disconnect
- [ ] 13.27 P deletion
- [ ] 13.28 P extensible en and pt-PT

### 14 Home

- [ ] 14.01 P identity
- [ ] 14.02 P discoveries
- [ ] 14.03 P quests
- [ ] 14.04 P medals
- [ ] 14.05 P XP
- [ ] 14.06 P seasons
- [ ] 14.07 P friends
- [ ] 14.08 P recent rewards
- [ ] 14.09 P weekly stories
- [ ] 14.10 P working destinations
- [ ] 14.11 P account state
- [ ] 14.12 P navigation
- [ ] 14.13 P visual consistency
- [ ] 14.14 P values
- [ ] 14.15 P illustrations
- [ ] 14.16 P terminology
- [ ] 14.17 P remove misleading controls
- [ ] 14.18 P gate unavailable actions

### 15 D1

- [ ] 15.01 P accounts
- [ ] 15.02 P sessions
- [ ] 15.03 P derived evidence
- [ ] 15.04 P progression
- [ ] 15.05 P registry
- [ ] 15.06 P certificates
- [ ] 15.07 M quest state
- [ ] 15.08 M seasonal state
- [ ] 15.09 G social identity
- [ ] 15.10 G relationships
- [ ] 15.11 G invites
- [ ] 15.12 G challenges
- [ ] 15.13 M inventory
- [ ] 15.14 M preferences
- [ ] 15.15 M discoveries
- [ ] 15.16 P consent
- [ ] 15.17 M publications
- [ ] 15.18 M economy
- [ ] 15.19 P isolation
- [ ] 15.20 P transactions
- [ ] 15.21 P idempotency
- [ ] 15.22 P minimization
- [ ] 15.23 P compatible migrations
- [ ] 15.24 P recovery

### 16 Safeguards

- [ ] 16.01 P authentication
- [ ] 16.02 P authorization
- [ ] 16.03 P isolation
- [ ] 16.04 P ownership
- [ ] 16.05 P token protection
- [ ] 16.06 P webhook signatures
- [ ] 16.07 P replay
- [ ] 16.08 P input validation
- [ ] 16.09 P throttling
- [ ] 16.10 P enumeration
- [ ] 16.11 P social abuse
- [ ] 16.12 P withdrawal
- [ ] 16.13 P retention
- [ ] 16.14 P deletion
- [ ] 16.15 P revocation
- [ ] 16.16 P sensitive data
- [ ] 16.17 E live secrets
- [ ] 16.18 P logging
- [ ] 16.19 P database recovery
- [ ] 16.20 E publish notice
- [ ] 16.21 E provider clearance
- [ ] 16.22 P exercise gate
- [ ] 16.23 P sharing gate
- [ ] 16.24 P credentials gate
- [ ] 16.25 P competition gate
- [ ] 16.26 P no AI transfer or training

### 17 Release

- [ ] 17.01 E authorized accounts
- [ ] 17.02 E OAuth
- [ ] 17.03 E import
- [ ] 17.04 E large histories
- [ ] 17.05 E creation
- [ ] 17.06 E edits
- [ ] 17.07 E deletion
- [ ] 17.08 E personality
- [ ] 17.09 E progression
- [ ] 17.10 E medals
- [ ] 17.11 E credentials
- [ ] 17.12 E customization
- [ ] 17.13 E invitations
- [ ] 17.14 E quest completion
- [ ] 17.15 E rollover
- [ ] 17.16 E isolation
- [ ] 17.17 E disconnect
- [ ] 17.18 E erasure
- [ ] 17.19 P responsive
- [ ] 17.20 P localization
- [ ] 17.21 P keyboard
- [ ] 17.22 P reduced motion
- [ ] 17.23 E CPU
- [ ] 17.24 E memory
- [ ] 17.25 E storage
- [ ] 17.26 E requests
- [ ] 17.27 E migrations
- [ ] 17.28 E secrets
- [ ] 17.29 E callback
- [ ] 17.30 E webhooks
- [ ] 17.31 E schedule
- [ ] 17.32 P rollback
- [ ] 17.33 E restricted deployment
- [ ] 17.34 E public deployment
- [ ] 17.35 E independent judges
- [ ] 17.36 M submission materials
- [ ] 17.37 P manual submission only

### 18 Delivery

- [ ] 18.01 P dependency order
- [ ] 18.02 P incremental branches and verified pushes
- [ ] 18.03 P targeted tests
- [ ] 18.04 P recovery notes
- [ ] 18.05 M independent final verification
- [ ] 18.06 E reviewed release
