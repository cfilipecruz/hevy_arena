# Hevy Arena

Hevy records your workouts. Arena discovers what kind of gym person you've become.

Prioritize private sync and safety, then individual discovery and rewards. Pursue one private challenge before broader competition after clearance. Pilot means developer-only disclosed read access. Shared requires written Hevy approval and separate participant consent. Local prototypes confer no release permission. See CURRENT_STATE.md for delivery and docs/HEVY_REVIEW.md for authorization.

## Scope and acceptance

- OAuth, history, webhooks, edits and erasure (P0, Pilot). No duplicates, stable unique count equals provider count, edits and deletes replay, revocation erases
- Eligibility and safety (P0, Pilot). Missing evidence holds awards, warmups excluded, weekly cap, private corrections
- Onboarding and reveal (P0, Pilot). Skip, replay, sparse path and translated evidence
- Evolving personality (P0, Pilot). Explain matches, alternatives and sustained prior identities
- Permanent XP, levels and humorous ranks (P0, Pilot). Credits reconcile, no spending, rank titles and next threshold
- Progression ledger (P1, Pilot). Audit day, points, cumulative XP, level and rank changes
- Bronze, Silver, Gold, Legendary and mystery collectibles (P0, Pilot). 105 discoverable stage records, locked states, details, filter, pin and replay
- Weekly missions (P0, Pilot). Feature one goal and group timing, XP and expandable milestones with the calendar
- Historical self-challenge (P1, Pilot). Compare equal 2, 4 or 8 week periods and open source cards. A four-week match stamps the last active closing week
- Weekly themed solo events (P1, Pilot). Current, history, preview and capped cosmetic rewards
- Weekly cards (P1, Pilot). Browse active weeks, XP, identities and earned medals
- Lifetime milestones and private profile (P1, Pilot). First day, anniversary, monthly chart, selected title and three featured medals
- Account, privacy and accessibility (P0, Owner + Hevy). Settings always available, deletion verified, WCAG 2.2 AA audit
- Additional language packs (P1, Owner review). Key parity, plurals, dates and layout verified per locale
- Private certificates, stickers and reactions (P1, Pilot). Private display, no claim of performance certification or outbound data
- Special themes, seasonal collectibles and custom challenges (P1, Pilot). Earn and equip cosmetics, choose comparison settings, preserve accessibility
- Exercise discovery, favourites, duration, volume and comparable records (P1, Hevy + owner). Correct variants, separate elapsed time from effort, exclude suspect logs, erase on correction
- Issuance and private verification (P1, Hevy + owner). Unique code, issuer, recipient, date, status, revoke and erase
- Public verification, optional QR and card exports (P2, Shared + public approval). Minimal lookup, expiry, unpublish and revoke, issuance only
- Local friends and high-five chains (P1, Independent). Device-local requests, contacts, blocking, manual replies, groups of up to six invitees and rematches
- Hevy-linked friends and private discovery (P2, Shared). Single-use invitation link or code, expiry, accept, decline, remove, block and hide profile
- Private duels and groups (P2, Shared). Select objective, duration and participants, show rules, progress, time left, results, trophies, titles, history and rematch
- Cooperative teams (P2, Shared). Private invitations, shared goal, capped contributions, collective celebration and awards, withdrawal
- Gym divisions and friends rankings (P2, Shared). Weekly standings, ties, promotion, demotion, season rollover and trophies independent of permanent levels
- Global ranking (P2, Explicit global permission). Opt-in audience, pseudonym, abuse review, removal and deletion
- Community events (P2, Explicit aggregation permission). Reusable individual and cooperative editions, limited collectibles, archive and preview
- Social achievements (P2, Shared). Friendship, rivalry, rematch and team humor, revocable evidence, no spam rewards
- Feed and further community or competition formats (P3, Shared + owner). Safety review, moderation, visibility and exit controls
- Arena Coins and reward marketplace (P3, Owner). Separate from XP, clear value and anti-abuse before activation
- External rewards (P3, Signed partners + owner). Written eligibility, fulfillment and support before any in-app mention

- Private season divisions (P1, Private review). Archive, return credit, promotion, demotion, rest and dated cosmetics
- Persistent account inventory and guidance (P1, Private opt-in). Restore saved configuration and entitlement checks after login. Undo stale eligibility and delete on request
- Challenge history and personal rematches (P1, Private opt-in). Attendance, weekday and weekend objectives, custom targets, history, completion and replay
- Exercise challenges and weekly discovery (P1, Sample). Compare history, replay targets, wear medals and export a card

Private review covers opt-in cross-device inventory, weekly targets, replay origins, guidance, profile choices and seasonal history after settled import. Corrected eligibility can withdraw rewards. Keep exercise evidence synthetic until separately approved. See [private progression](reference/PRIVATE_PROGRESS.md).

## Past self

Compare the last completed block against the previous block or one starting 13, 26 or 52 weeks earlier. Count each week once, even if it includes multiple visits. An empty earlier block cannot count as a win. The comparison shows the identity at each block’s last active day, XP and new pins. Choose a marked week to visit its card. The In sync seal always compares four closed weeks with the four directly before them, independently of the selected view. It requires activity in the closing week and gives no extra XP.

## Collection and events

75 cards include ten four-stage families and 65 standalone cards including 13 visible mysteries. Keep undisclosed vault rules separate. See docs/reference/ALBUM.md and docs/reference/VAULT.md.

Four modes rotate on a fixed Monday calendar. First-time participants and users without a feasible weekday match can qualify with one day. The pause event needs two logged days separated by at least two calendar days. Weekday matches use the preceding four weeks. No event adds XP. Completed events place a sticker on that week's Arena card. Reactions stay in memory. Profile → Seasons awards a stamp for three different designs in one calendar quarter, assigned by week start. Like the medals, historical editions are reconstructed from available data and can change after corrections.
