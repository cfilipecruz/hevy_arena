# First portrait · private review

This branch integrates the prerequisites in PRs #4 and #5. Review the onboarding commit separately. Do not release this branch automatically. The new schema and purpose require review before connecting a real account.

## Journey

Open the local sample from the landing page. Change sample cycles through early, evening, weekend, mixed, two-day and empty histories. All six run through the same day and XP calculator as the private view. The sample makes no API requests. Each diamond on the sealed medal represents one of the most recent 12 active days.

After four distinct eligible days, show one clue. Reveal immediately on request, with a sub-second medal turn. Skip goes directly to overview. The evidence and a rotating line of humor accompany a single historical summary. Progress, optional weekly goals and a browsable collection follow. The user can replay the reveal. Without enough history, go straight to progress and show the remaining days. No reward queue or forced wait.

## Data boundary

- Migration 0005 adds nullable eligibility to activity and staged changes. Import, webhook fetch and event reconciliation retain only this flag alongside the existing hash and start. Empty and warm-up-only saves earn nothing. Missing exercises or unrecognized set formats can leave eligibility unknown.
- The private session query requires the existing valid cookie and the explicit portrait request header. It returns qualifying start timestamps only for completed, reconciled, unexpired sessions with no queued events or unknown flags. Above 4096 eligible entries the portrait stays unavailable. No partial scoring. The session endpoint remains uncached.
- Local device time defines a day. Earliest qualifying start wins. Changing device time zones can change results. The browser scores in memory. Tab storage holds only the session expiry as a replay marker. Disconnect, expiry and session replacement remove the active portrait. No external analysis or additional scopes.
- Existing sessions lack evidence. Allow old sessions to expire before rollout and use a fresh, disclosed authorization. Validate the exercise fields with an authorized pilot. Confirm permission for derived eligibility and the updated disclosure, review D1 migration 0005 and measure Worker CPU before wider access. No remote migration or live testing was performed for this feature.
