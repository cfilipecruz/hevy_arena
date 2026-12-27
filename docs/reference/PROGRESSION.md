# Arena individual experience · design experiment 01

Hevy records your workouts. Arena discovers what kind of gym person you've become.

Run `node scripts/simulate.mjs` with project Node 24 for weeks 1, 12 and 52. Add `--json` for evidence, rewards and progress. The simulator uses invented inputs. The first reveal now shares its scoring function. See [First reveal](../archive/FIRST_REVEAL.md) for the private pilot and proposed local migration.

## Scoring proposal

- Use ordered replacements keyed by activity ID. A tombstone removes that activity. Reject invalid dates, future days and invalid hours. Require at least one non-warmup set with positive finite repetitions, duration or distance. Bodyweight counts. An empty save can sync successfully and earn zero. Missing evidence needs an explicit pending state in production.
- Use one user-selected time zone and calendar days, Monday through Sunday. Choose the earliest qualifying hour on each day. The prototype takes normalized local days and assumes completed activities. A real adapter must validate completion, timezone, timestamp and event order.
- Award 100, 25 and 10 XP for the first three distinct days each week. No further XP that week. No penalties for gaps, no volume or weight multipliers. Include eligible history, summarize backfill once and suppress old celebration queues. Recalculate for corrections. XP cannot be spent.
- Level L starts at 25 × (L − 1) × (L + 2). Ranks begin at levels 1, 4, 8 and 13. Rank describes participation. Long histories can exhaust ranks immediately. Test longer curves before release.
- Eight initial award IDs cover days 1/2/10/100, active weeks 4/12/52 and a return after at least 14 calendar days between starts. The return earns an Encore collectible once, with no XP bonus. Grow to 25–35 after tuning. Weekly mission templates count one, two or three distinct days. Present a single optional goal selected by the user. Extra goals never gate the weekly card.
- A personality uses the last 12 active days. Before four, show a developing portrait. At two-thirds agreement select the strongest pattern, breaking ties in order of before 09:00, from 18:00, then weekend. Otherwise use Freestyle. Show the actual numerator and denominator. Rotate localized punchlines by active week and stable template ID. Never infer character from missing records. The engine returns facts and IDs. The reveal rotates between two lines per pattern by active week.

## What happens after 12 weeks

| Synthetic schedule | Flat 50 per session | Proposed XP | Level | Level at 52 weeks |
|---|---:|---:|---:|---:|
| Once weekly | 600 | 1200 | 6 | 14 |
| Twice weekly, morning or weekend | 1200 | 1500 | 7 | 15 |
| Three evenings | 1800 | 1620 | 7 | 16 |
| Six days | 3600 | 1620 | 7 | 16 |
| Twice weekly with four weeks off | 800 | 1000 | 6 | 15 |
| Four sessions on one day weekly | 2400 | 1200 | 6 | 14 |
| Empty logs | 0 | 0 | 1 | 1 |

The six-day advantage falls from 6× to 1.35×. Splitting a day gives no extra points. Two and three days have similar level pacing, so distinct identity and cosmetics need to carry more of the experience. These are balance checks, with no evidence yet about retention.

## First minute and navigation

1. Landing shows the positioning line and a clearly marked example. Explain permissions before connection. Let people skip the intro.
2. Home shows sync completeness, then a personal emblem and one verifiable observation. With insufficient data, start with the first collectible or an empty-state explanation. Never invent a pattern from a partial import.
3. Reveal the level, XP to next level and one earned reward. Save automatically. Offer a replay and one optional mission.
4. Collection holds the weekly card, badges and titles. Challenges holds optional personal goals. Settings holds language, timezone, privacy and erasure. Keep social surfaces out of this pilot.

Test a dark enamel emblem with lime lettering against a cream and cobalt athletics ticket. Use the same evidence, order and controls. Reserve motion for the emblem settling and the reward reveal. Support reduced motion, keyboard navigation, narrow phones and Portuguese copy expansion. Verify WCAG 2.2 AA before shipping. [Frontend Design](https://github.com/anthropics/skills/blob/main/skills/frontend-design/SKILL.md) was considered for art direction. No skill or package was installed.

## Release boundary

The production activity index cannot establish set eligibility. Migration 0005 is local only. Before any real use, confirm Hevy permissions, privacy disclosures, timezone choice, minimal derived evidence and erasure. Reconcile edits and deletions before enabling awards. Profile bounded batches against the Worker CPU budget. Keep raw sets, notes, tokens and real histories out of the simulator.
