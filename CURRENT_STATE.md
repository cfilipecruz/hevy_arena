# Private history candidate

Branch `fix/complete-private-history` builds on PR #16. Apply migrations through 0008 locally with Node 24 and `npm run test:e2e`. Run `npm run check` for types, unit tests, build and Worker dry run.

Synthetic tests cover 7,306 eligible starts, mid-read changes and deletion during credential lookup. Production remains the invitation-only pilot. Live resource use and provider parity await validation. See [integration priorities](PLAN.md).
