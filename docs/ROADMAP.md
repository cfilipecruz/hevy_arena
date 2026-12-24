# Hevy Arena · authoritative product roadmap

Hevy records your workouts. Arena discovers what kind of gym person you've become.

Personality creates curiosity. Progression creates commitment. Rewards encourage return. Night Press stays mobile first, private by default, bilingual and free to operate. This file supersedes earlier scope lists and schedules. Other documents are implementation notes or dated evidence. Update the relevant rows with every change. Completed means implemented and checked in the candidate. Production is still the invitation-only sync pilot.

## Delivery sequence

1. **Now through 31 December 2026** — Consolidate the evaluation from PR #8, private weekly themes, a dated XP ledger and collectible rewards. Prepare the [review request](HEVY_REVIEW.md). Do not merge the overlapping PRs #3–8 independently. Review the cumulative diff against main and verify that the final head contains all prerequisites.
2. **1–7 January** — Confirm portal scopes, publication of the privacy notice and judge access. Validate count parity, edits, revocation, erasure and resource cost in a controlled pilot after permission. Test the individual experience end to end. No paid upgrade or live migration without clearance.
3. **8–11 January** — Stabilize and freeze. Prioritize a memorable reveal, transparent progression and useful recurring rewards. Exercise comparisons, durable credentials and shared services are at risk because of permission, evidence and persistence dependencies. If approved early, prioritize one private challenge over leagues. Otherwise retain all in backlog and keep the competition build individual.
4. **12–15 January** — Test both languages, narrow screens, keyboard, reduced motion, denial and disconnect. Rehearse judge access with separate accounts. Prepare a short synthetic walkthrough and accurate submission description. Target 15 January. [Rules](https://www.hevyapp.com/labs/rules/) close entries 17 January 2027 at 07:59 UTC. Do not claim eligibility without the required working connection and access.
5. **Following clearance** — Credentials and richer private evidence, then friends and private challenges, teams, seasons and community. Recheck approval per audience. New architecture, paid resources and sensitive collection need owner review. No external feature depends on a promised approval date.

## Collector edition

The five-year sample has one eligible day per week. The long haul requires 156 active weeks plus a visit on or after the third anniversary. Keeper of the keys needs that anniversary and four calendar years with at least 36 active weeks each. Assign a week to its first eligible day. Breaks never reset these totals. Tiers express the design difficulty of the rule. No population estimates or extra XP. Three locked secrets hint at timing, dates and a comeback. Nine keep the rule concealed until discovery.

Reserve a shared secret for two consenting challengers completing their own sustainable weekly goals during the same challenge. Keep it outside the individual catalog until written authorization, opt-in and withdrawal handling are available.

Museum piece requires 48 distinct active months across at least five years. Turn a card with Enter, Space or tap. The enlarged reverse shows the first unlock and its active week count. Turn it back with the same controls or Escape.

## Discovery

The direct route exposes all tabs. Guided visitors get one optional suggestion at a time after the first pin, XP and weekly goal. Cards require an active week for a suggestion. Past self needs two comparable blocks. Events remain available through More to explore. Profile settings can switch paths. Only UI preferences and visited feature names are remembered on this device, separately for samples and private use. Replaying the reveal is explicit.

## Past self

Compare the last completed block against the previous block or one starting 13, 26 or 52 weeks earlier. Count each week once, even if it includes multiple visits. An empty earlier block cannot count as a win. The comparison shows the identity at each block’s last active day, XP and new pins. Choose a marked week to visit its card. The In sync seal always compares four closed weeks with the four directly before them, independently of the selected view. It requires activity in the closing week and gives no extra XP.

## Inventory

P0 = competition critical, P1 = individual depth, P2 = conditional expansion, P3 = long term. S = contained component, M = multi-view or data rule, L = lifecycle across systems, XL = new service or trust boundary. Tests listed are evidence already obtained. A dash means untested. Pilot means developer-only read-workout access with disclosure. Shared means written Hevy authorization and separate participant opt-in. See [technical findings](INVENTORY.md) for API limits.

| Feature and purpose | Status | Priority / effort | Dependencies | Permission | Acceptance criteria | Tests | Remaining limitation |
|---|---|---|---|---|---|---|---|
| OAuth, history, webhooks, edits and erasure | In progress | P0 L | Worker, D1, migration 0005 | Pilot | No duplicates, stable unique count equals provider count, edits and deletes replay, revocation erases | Live import, creation, deletion and expiry, synthetic rollback | Validate live edits, revocation, CPU and count |
| Eligibility and safety | In progress | P0 M | Qualifying sets | Pilot | Missing evidence holds awards, warmups excluded, weekly cap, private corrections | Unit and connector | OAuth parity and 4096-start bound |
| Onboarding and reveal | Completed | P0 M | Local day evidence | Pilot | Skip, replay, sparse path and translated evidence | Browser | Single-device snapshot |
| Evolving personality | Completed | P0 M | Latest 12 active days | Pilot | Explain matches, alternatives and sustained prior identities | Unit and browser | Time-based only |
| Permanent XP, levels and humorous ranks | Completed | P0 M | Distinct days | Pilot | Credits reconcile, no spending, rank titles and next threshold | Unit and replay | Rebuilt from available history |
| Progression ledger | Completed | P1 M | Weekly journal | Pilot | Audit day, points, cumulative XP, level and rank changes | Unit, replay | Limited to eligible starts |
| Bronze, silver, gold, legendary purple and secret medals and animated unlocks | Completed | P0 M | Dated rules | Pilot | 36 rules including 12 secrets, locked states, details, filter, pin and replay | Unit and browser | Exercise rules excluded |
| Weekly missions | Completed | P0 M | Prior four weeks | Pilot | Show timing, reasons, status, remaining work, reward, archive and preview | Browser | Limited rotations |
| Historical self-challenge | Completed | P1 M | Four or more completed weeks | Pilot | Compare equal 2, 4 or 8 week periods and open source cards. A four-week match stamps the last active closing week | Unit and browser | Consistency only |
| Weekly themed solo events | Completed | P1 M | Week boundaries | Pilot | Current, history, preview and capped cosmetic rewards | Unit replay and correction | Active-week archive only |
| Weekly cards | Completed | P1 M | Journal | Pilot | Browse active weeks, XP, identities and earned medals | Browser | No export |
| Lifetime milestones and private profile | Completed | P1 M | Local calendar | Pilot | First day, anniversary, monthly attendance, selected title and medal | Unit and browser | Selection lasts one visit |
| Account, privacy and accessibility | In progress | P0 L | Consent and release review | Owner + Hevy | Settings always available, deletion verified, WCAG 2.2 AA audit | Browser, keyboard, motion | Full assistive technology audit pending |
| Additional language packs | Approved and pending | P1 M | Translation keys | Owner review | Key parity, plurals, dates and layout verified per locale | EN and pt-PT | No further locale selected |
| Private certificates, stickers and reactions | Completed | P1 M | Earned medals and weekly cards | Pilot | Private display, no claim of performance certification or outbound data | Browser incl. revisit | Private display only. Reactions last one visit |
| Special themes, seasonal collectibles and custom challenges | In progress | P1 M | Event journal and profile | Pilot | Earn and equip cosmetics, choose comparison settings, preserve accessibility | Browser, seasonal stamp and period selector | Warm accent available. More themes and configurable objectives pending |
| Exercise discovery, favourites, duration, volume and comparable records | Awaiting external authorization | P1 L | Minimal aggregates, reliable metadata | Hevy + owner | Correct variants, separate elapsed time from effort, exclude suspect logs, erase on correction | Schema inspection | No richer data stored |
| Issuance and private verification | Awaiting external authorization | P1 L | Durable receipt and lifecycle | Hevy + owner | Unique code, issuer, recipient, date, status, revoke and erase | — | No issuance registry |
| Public verification, optional QR and card exports | Awaiting external authorization | P2 XL | Registry and visibility | Shared + public approval | Minimal lookup, expiry, unpublish and revoke, issuance only | — | Disabled |
| Local friends and high-five chains | Candidate | P1 M | Browser identity | Independent | Device-local requests, contacts, blocking, manual replies, groups of up to six invitees and rematches | Browser and unit | No central sync or Hevy data |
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

## Candidate walkthrough

Use the fictional example from the landing page. In Overview open XP history and switch to level changes. In Missions open Solo events to see the current edition, next week or a past active week. Four modes rotate on a fixed Monday calendar. First-time participants and users without a feasible weekday match can qualify with one day. The pause event needs two logged days separated by at least two calendar days. Weekday matches use the preceding four weeks. No event adds XP. Completed events place a sticker on that week's Arena card. Reactions stay in memory. Profile → Seasons awards a stamp for three different designs in one calendar quarter, assigned by week start. Like the medals, historical editions are reconstructed from available data and can change after corrections. Collection → earned medal → Achievement certificate shows an unverified personal keepsake. There is no public receipt.

## Navigation and release contract

Overview opens personality evidence and progression. Collection owns medals, personal displays and rewards. Missions owns weekly goals, past self, cards and events. Profile owns titles, settings, visibility and account controls. Hide unavailable actions. The separate [Friends view](FRIENDS.md) handles manual exchanges. After authorization add a connected social area with invitations, friends, private play and standings. Keep public credential lookup separate and opt-in.

Every batch requires a dedicated branch, conventional commits, verified push, synthetic tests and responsive review. Keep personal data, tokens, private URLs and screenshots out of Git. Reconcile history before scoring, never double-pay, never reward weight or unbounded frequency. Social scoring starts with one credit per eligible day up to three per week, equal ties, no strength metric and no penalty to lifetime XP. Simulate before adoption. Confirm actual CPU per route, included quotas, deletion, reviewed migration, rollback and deployed revision before calling a release complete.
