# Hevy integration review preparation

Draft for the owner, 23 December 2026. No submission yet. The [portal](https://developers.hevy.com/apps) last showed Development. Keep the 24-hour pilot private.

## Proposed description for Hevy

Hevy Arena is an independent companion for people who already log workouts in Hevy. We are testing a private read-only connection that displays the connected person's sync status and workout count. The planned experience gives that person a playful summary of their own habits, progression and collectible achievements. The game rules and visuals are prototypes with synthetic data. No provider data is shared publicly, used for cross-user analytics or sent to an AI service.

We request permission to read workouts, their changes and individual workouts after signed creation notifications. We use OAuth, never write workouts and do not provide a replacement tracker. Our registered app also lists read-exercise and read-profile. We do not call those extra endpoints. Please confirm how we can narrow the existing registration to read-workout without replacing the app and how reviewers and Labs judges can use their own accounts.

Cloudflare hosts the application and processes requests. D1 stores session, account and workout digests, timestamps, cursors and encrypted OAuth credentials. A webhook ID is encrypted for retrieval. Temporary change rows are removed when a pass commits. We do not persist workout titles, notes, profile photos or raw responses. Disconnecting in Arena deletes the connection and dependent active rows. Hevy authorization can also be revoked in Apps and AI plugins. Remote revocation is detected on rejected API access or renewal. In the pilot sessions expire after 24 hours and the next successful scheduled cleanup removes expired data.

## Reviewer walkthrough once access is approved

1. Open a freshly issued private invitation. Check the disclosure and switch between English and Portuguese. Use your own account. Never send tokens, passwords or callback links.
2. Decline once with a separate invitation. Confirm no session starts. With another invitation, authorize and verify the workout count after the paged import. Reload and verify persistence.
3. Save a normal workout in Hevy. Verify one new record. Edit its start time, check the change during reconciliation, then remove the test entry if appropriate. Verify that only the matching activity disappears.
4. Choose Disconnect and erase data. Verify anonymous status after reload and remove the authorization in Hevy. Separately test revocation from Hevy first with an authorized test account.

## Release checklist

- Confirm the actual portal form, scope reduction, tester access and development limit with Hevy. Do not send the owner’s invitation. Judges require independent access under the [Labs rules](https://www.hevyapp.com/labs/rules/).
- Provide the controller identity, contact, published privacy URL, purposes, lawful basis, applicable sensitive-data condition, processors, transfer safeguards, backup retention, restoration and deletion procedures. Review the [terms](https://developers.hevy.com/terms) before submitting.
- Real creation, historical sync, token renewal and deletion reconciliation passed. Synthetic tests cover editing, authorization failures, local erasure and rollback. Real edit, revocation, erasure and expiry still require independent confirmation. Do not revoke the active owner session for QA.
- Confirm what minimal set evidence can be processed and retained for progression. Update disclosures and submit material changes before activation. Sharing and leaderboards require explicit separate approval.
- Submit through Hevy Arena → Apply for review with current screenshots, a working reviewer flow and the privacy URL. Record the decision, permitted scope and date. Competition entry is a separate step.
