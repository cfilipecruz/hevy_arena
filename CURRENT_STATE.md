# Private progression review candidate

Node 24.24.0 passed 83 unit tests, type checking, build and Worker dry run after the consent version fix. Remote main verified at b8188bd.

**Local evidence** · 83 unit tests across 13 files and 52 browser scenarios passed after both merges. Type checking, Vite, the Worker dry run and local migrations passed. The browser test fixes the expiry of a mock session across refreshes to match the real cookie lifetime. Mobile coverage includes a fresh authenticated browser at 375px. Cookie authorization is synthetic. The full integration gate remains open.

Branch `feat/persistent-arena` integrates both reviewed candidates from the current main base. The private history and discovery commits and tests remain in the ancestry. Production is the invitation-only connector pilot. Local schema now includes 0008 history revision, 0009 private progress and 0010 independent inbox preferences.

## Authenticated flow

Use Node 24, `npm run check` and `npm run test:e2e`. The latter applies local D1 migrations. The authenticated Playwright scenario in tests/progression.spec.ts uses fictional qualifying starts and a synthetic authenticated boundary with the real router and SQLite. No provider credentials are needed. Both migration and browser testing are local.

1. Once history has settled, expand the account consent prompt and choose private saving. The first chosen calendar zone sets week and season boundaries across devices.
2. Quests → expand the weekly challenge. Choose attendance, weekdays or weekends, a target or an earlier week. Replay a past target and inspect credited days. The weekly planner, reactions, completion ledger and replay origins survive new sessions.
3. Profile → inventory shows unlock rules and equipment. Choose a season pass, pin, title and theme. Profile settings also save selected medals, rank and guidance. Weekly recap → choose an active week, inspect totals and save a private SVG locally.
4. Sign out to erase the active connection and retain the saved profile. Reauthorize the same provider account and wait for sync. Delete the profile independently via its consent control. Disconnect and erase removes both. Private vault credentials remain session-bound.

The [account design](docs/PRIVATE_PROGRESS.md) explains activation, storage, correction and limits. [Integration priorities](PLAN.md) tracks owner and provider decisions. New connected features require approval before release. Browser-only examples remain separate. Exercise comparisons require additional evidence. The independent inbox is local only.
