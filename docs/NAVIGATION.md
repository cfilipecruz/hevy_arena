# Arena navigation

Home, Medals, Quests, Seasons and Friends are available after onboarding. The header avatar opens Profile and stays accessible while scrolling. At 760 CSS pixels or narrower, a five-column bottom bar reserves safe space for the device inset. A sticky top row takes over on larger displays. Browser back and forward restore destinations in the current document. Only the destination is added to browser history. The compact language control remains in the header.

## Quests

Home opens the featured weekly goal with its rules expanded and keyboard focus on the quest. For a completed target, the same shortcut opens the current weekly recap with earned goals expanded. The Quests tab keeps its usual entry point. The season heading uses the numbered tour and year assigned to the current Monday. The participation status appears below it.

**For you** features the next reachable weekly target from recent active weeks. The featured XP amount belongs to that milestone. The calendar and three daily XP entries form one section. Open an entry to see the goal, its rules and any available tracking action. Track a goal or match the number of training days in a selected past week, capped at three. The pick changes Home for the visit. Guided visitors also see an optional discovery hint. XP comes only from the first eligible workout on each of the first three distinct local training days, with no second payment for a replay or challenge.

**Weekly path** uses local calendar dates. Today is available only if it has no qualifying start. The recommended target and past-week rematches cannot exceed the number of distinct days still possible, capped at three. Select a day to inspect its credit, sticker or frequency over the four previous weeks. An open day can be marked as a tentative return, visible on Home for the current visit. This mark is held in memory, sends no reminder and cannot award credit. Resetting the sample week clears it. An earlier weekly card can start a reachable rematch.

**Friends** opens a cooperative quest inside Quests on the [local test server](SOCIAL_LOCAL.md). Choose Team quests & invites, then find an Arena contact or redeem a code. Participants join or decline explicitly and contribute once. Hosts can replay a closed round from Challenge history. The separate manual exchange remains available through the Friends destination and offline. No workout, Hevy name or XP is sent to another participant.

**Team updates** appear after opening a local account in the embedded inbox. From For you, open incoming friend requests or resume the next team round. From History, select the team pin count to revisit closed rounds and start a rematch as host. The inbox settings let you hide these shortcuts for the visit and separately control automatic refresh.

**Practice rounds** are available under Quests → Friends in the fictional demo, including the offline file. Accept the sample invitation, take a turn, then inspect the pin in History. Try a rematch or invite one or more sample teammates to a different prompt. Fictional teammates automatically contribute. Reset practice, switch sample or reload to clear this in-memory state. The practice room makes no requests, grants no training XP and never changes the shared inbox. Each objective uses the same illustrated card and controls as the local inbox.

**Events** offers the current event, upcoming edition, previous editions and season progress. Joining highlights an unfinished event for this visit. A qualifying workout earns the weekly sticker regardless of tracking. The join button gives way to a preview of the next event when all valid weekdays have passed or a two-day gap is no longer possible. The season stamp needs three distinct designs. **History** opens active weeks newest first, including completed milestones so far this week. Choose a week to inspect its card, stamps and awards. Reactions are temporary.

For a hands-on demo, open Quests → Replay sample week → Past self → Take the challenge. Open Events and join the event, then return to For you. Add two demo workouts to match the initial profile’s target and earn its sticker. The third brings the week's total to 135 XP. Reset restores the sample. The rehearsal reuses the scoring engine with a fictional calendar in memory. It is unavailable on personal profiles.

## Profile and preferences

Overview shows the chosen title, personality, level and rank. Six bars count distinct local training days by calendar month, including months with no logged days. All active months shows the full list. The milestone timeline pairs the first eligible training day with the latest level change. Expand Personality history for changes sustained for two days. The three showcase slots stay empty until the player chooses an earned stage. Open a medal to move or remove it. Edit showcase and Settings → Customize profile edit the same selection. The medal back adds a stage to the showcase. Rank and title choices stay separate.

Language, warm accents, motion reduction and explicit tip preferences use this browser's storage when available. System motion reduction takes precedence. Selecting a guided or direct entry still works independently of a saved tip preference. Titles and featured medal IDs persist per fictional sample only. Private selections stay in memory. There is no cross-device preference sync. Calendar rules stay fixed to the device time zone and Monday weeks. Changing a scoring boundary could alter historical XP.

In Settings, the manual code shortcut opens invitation and blocking preferences for an existing identity. On the local test server, the shared inbox shortcut opens its separate controls. Each requires a local identity. The session check time is the last successful status read in this browser. The service does not provide a separate last successful workout sync timestamp.

## Privacy and validation

The sample controls belong to the explicit demo. Session status resolves before showing the landing page. Live connection details collapse after a usable snapshot arrives. Disconnect remains available through the Hevy connection disclosure or Profile settings. A Friends invite returns to the landing route.

Run tests/design.spec.ts, tests/quests.spec.ts, tests/network.spec.ts and tests/navigation.spec.ts with the browser suite. It checks nine viewport sizes, both supported languages, touch target dimensions, goal selection, social entry, browser back and the absence of sample controls during a mocked personal session. Browser emulation cannot assess a physical handset's gestures or screen reader output.

Home leads with the weekly target and links recent and upcoming medals to their requirement sheets. Its lifetime panel opens the rank timeline. Wearing an earned title leaves the current rank and lifetime XP intact.

Seasons tracks personal event designs by the Monday of each week. The countdown ends on the first Monday of the next quarter. Three distinct designs earn the season stamp. The fourth completes the set. The archive lists earlier quarters with recorded activity. Personal participation is unranked.

The reward inventory shows appearance, equipped title, animated medals and season stamps. Selecting an occupied slot replaces its medal. Replay onboarding is available only in Profile settings. Edit profile lets you use your gym personality or an illustration from an earned medal as your avatar. The header uses the same illustration. Choosing a title or replacing a featured medal leaves it in place. The standalone sample keeps these choices separately for each fictional player. Connected profiles keep choices in memory.
