# Private history candidate

Branch `fix/complete-private-history` builds on PR #16. Apply migrations through 0008 locally with Node 24 and `npm run test:e2e`. Run `npm run check` for types, unit tests, build and Worker dry run.

Synthetic tests cover 7,306 eligible starts, mid-read changes and deletion during credential lookup. Production remains the invitation-only pilot. Live resource use and provider parity await validation. See [integration priorities](PLAN.md).
# Current candidate

Validation on Node 24 passed 69 unit tests and 51 browser tests. Local D1, type checking, the production build and the Worker dry run passed. The browser flow covers historical replay, a 320px profile, season progress, sticker selection and the SVG download. Team honours were checked at three widths.

Branch `feat/arena-discovery` starts at main b8188bd (PR #16). The earlier private-history work is on a separate review branch. This branch uses the schema through 0007.

Open `/?demo` and skip the reveal. Home suggests a discovery. Open Profile → Exercise log for a record, load and rep comparison, frequency and style. Open Division history for the current goal and archived quarters. The five-year sample spans multiple quarters.

In Quests expand the weekly challenge, choose a past week and set a target. Replay it in the current week. The sample week simulator can change the result. Equip a stamp, theme and title in Profile and download a card from the weekly recap. Practice team victories unlock a team sticker. Choices reset on reload or sample switch.

All set facts are generated fixtures. The live portrait never supplies evidence to the demo. Production is the invitation-only pilot. The only shared additions are derived honours inside the existing local test inbox. Review [the plan](PLAN.md) before any integration work.
