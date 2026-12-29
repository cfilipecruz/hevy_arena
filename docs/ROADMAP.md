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
| Eligibility and safety | In progress | P0 M | Qualifying sets | Pilot | Missing evidence holds awards, warmups excluded, weekly cap, private corrections | Unit and connector | OAuth parity and 4096-start bound |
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
