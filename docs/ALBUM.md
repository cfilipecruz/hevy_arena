# Collection and evidence

The journal rebuilds from normalized qualifying days in chronological order. Each day uses the earliest eligible local hour. Incomplete records hold the authenticated portrait. Rules use calendar days and Monday weeks, with no fixed offset or 24-hour assumptions. The calendar set uses Gregorian civil dates as optional discoveries. It gives no holiday bonus. Device timezone changes can reclassify local dates. The vault fixes an IANA timezone at first access during the connection.

## Evolving stages

| Family | Bronze / Silver / Gold / Legendary | Evidence |
| --- | --- | --- |
| Training days | 1 / 2 / 10 / 100 | Distinct training days, including imported days |
| Active weeks | 4 / 12 / 52 / 156 | Distinct weeks with training |
| Frequent flyer | 25 / 75 / 250 / 750 | Distinct training days |
| Long-term relationship | 1 / 2 / 4 / 7 | Elapsed calendar anniversaries at a visit |
| Steady hand | 2 / 6 / 16 / 36 | Months containing three separate training weeks |
| Punch card | 5 / 40 / 150 / 500 | Weekly mission credits, up to three per week |
| Echo chamber | 2 / 12 / 52 / 156 | Weeks matching a day of the previous week |
| Off the grid | 2 / 6 / 15 / 36 | Months containing three distinct weekdays |
| Bridge builder | 2 / 10 / 30 / 72 | Weeks with a gap of at least two calendar days between visits |
| Clockwork | 2 / 8 / 24 / 48 | Months with a repeated clock hour on different days |
| Season ticket | 2 / 4 / 8 / 16 | Calendar quarters with activity in every month |
| Shuffle mode | 2 / 5 / 12 / 28 | Months with early, daytime and evening visits |

The 100-day milestone uses its original eligibility. All other evolving Legendary stages also require a training day at least three calendar anniversaries after the first. February 29 rolls to March 1 in non-leap years. The threshold is inclusive. These are design targets, without population rarity claims. At two days per active week and 45 active weeks a year, 750 days take about 8.3 years and 500 missions take about 5.6 years. There are no streak penalties. No collectible, certificate or replay adds XP.

Each entry uses a stable rule ID, version, tier, target, progress and first qualifying local day. Historical corrections rebuild dates and invalidate inconsistent receipts on audit. Offline samples cannot issue or verify credentials. Session-backed audit distinguishes historical and later activity. Exact on-screen evidence varies by rule and remains a derived summary. Do not retain source workouts in documentation or screenshots.

## Interaction and checks

Use the five-year sample, open Medals → Filters, select Evolving, then choose any of the four in-card controls. Numbers 1 to 4 stay visible. A diamond marks the highest earned tier, ticks mark earlier stages and locks mark future stages. A white outline marks the selection. Tap the art or press Enter or Space to rotate. Open the certificate for supporting evidence. Turn back by tapping the text or using Escape. Certificate viewing is a separate explicit action.

The front reserves the same space for the illustration, three-line name, rarity and award date or lock state. Only evolving medals get a tier control. On a single-stage medal the reserved footer is part of the flip target. The back can use the whole height when there are no tiers. Clear filters restores the original sorting as well.

The card uses a perspective parent and a rotating preserve-3d child with two backface-hidden faces. See [DeSandro](https://3dtransforms.desandro.com/card-flip), [the W3Schools working example](https://www.w3schools.com/howto/howto_css_flip_card.asp) and [MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/backface-visibility). The 800 ms transition is suppressed by reduced motion. The geometry test samples the actual transform at 40, 89, 138 and 180 degrees and compares all grid coordinates.

Local tests use invented data. The separate owner audit replayed connected workout pages in memory with the same eligibility function and Europe/Lisbon calendar. It checked ID uniqueness, pagination, a repeated first page, reversed order and inclusion/exclusion of the day of each unlock. This is a snapshot, not an independent production database reconciliation. Production load, session parity, consent, real-device assistive technology and Hevy review remain release gates. Exercise preference, strength, repetitions and duration awards are intentionally absent until supported by reliable authorized evidence.
