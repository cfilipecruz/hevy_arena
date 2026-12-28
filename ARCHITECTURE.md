# Repository map

React and TypeScript live in src/. Follow imports from main.tsx (entry, locale, connection) to Experience.tsx (navigation and guidance).

| Feature | Views | Domain |
|---|---|---|
| Identity and XP | Connection, Player, Ledger | portrait, progression |
| Medals and profile | Collection, Medal, Profile, Vault | journal |
| Quests and cards | QuestBoard, Weeks, Sprint, Events | questPlan, journal |
| Friends and teams | Friends, Network, Inbox, TeamRounds | circle, team |

Shared artwork lives in Scenes and Medal. See src/locales, system.css and feature styles. Interaction rules live in [design system](docs/DESIGN_SYSTEM.md).

Hono enters through worker/index.ts. Follow auth and webhook into connection, identity, eligibility and reconcile for provider sync and D1. See social for local exchanges and vault and discoveries for private evidence. AccountAccess queues private changes. Player edits showcase slots. Studio renders challenges and season passes. Connection applies the saved calendar. Worker progress validates commands against history and src/account.ts derives inventory. See [private progress](docs/reference/PRIVATE_PROGRESS.md).

Schema lives in migrations/, synthetic checks in tests/, simulation in scripts/. README covers operations.

Keep domain rules independent of React. When extending a feature, colocate related views and extract repeated persistence or provider operations behind narrow functions when warranted.
