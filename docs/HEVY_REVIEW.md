# Hevy integration review preparation

Draft for the owner, 23 December 2026. No submission yet. The [portal](https://developers.hevy.com/apps) last showed Development. Keep the 24-hour pilot private.

## Production trace

Checked 2 January 2027. [Labs rules §2](https://www.hevyapp.com/labs/rules/) permit initial testing with up to 10 connected accounts. [Terms §§4–9](https://developers.hevy.com/terms) distinguish permitted testing from general distribution, require submission of material changes before activation and restrict display to the authorizing person. There is no separate per-medal permission in those rules. The record here does not establish which private features were described to Hevy. Confirm the current Portal description, submission history, conditions and connected-user count before broadening the test. The Portal required login. D1 had zero active sessions at inspection. Session expiry does not remove a provider grant or prove a free provider slot.

1. The previous homepage exposed only examples and Friends. The new default checks the session and offers a private connection. Only an explicit `?demo` selects synthetic data. An invitation fragment is removed before rendering. The form also accepts a private link. Access and consent are fetched from the Worker and verified at sign-in. A one-use invitation is an Arena control, not a Hevy requirement.
2. [OAuth](https://developers.hevy.com/authentication) uses the registered app permissions, a one-use browser-bound state and the production callback at `/api/auth/hevy/callback`. The current start reached Hevy login. A simulated denial and replay ended without a grant. A successful current exchange, exact current scopes and remaining capacity require signed-in verification. Recorded scopes are read-workout, read-exercise and read-profile. Only workout endpoints are called.
3. The server exchanges the code, encrypts rotating credentials and replaces only the matching account's session. Ten live sessions is a local ceiling. Hevy can reject a connection earlier. A secure HttpOnly cookie identifies the 24-hour session. Provider IDs are digested, never sent to the game. Expiry cleanup runs every ten minutes. Disconnect deletes the active connection and dependent records. Remove the grant separately in Hevy.
4. The browser advances five workouts at a time. D1 saves start times, workout digests and a qualifying-set flag together with the cursor. A signed creation notification queues a fetch. Polling and the scheduled job reconcile edits and deletions. The initial result requires a settled cursor, an empty queue and known eligibility. Ineligible workouts cannot earn progress.
5. The production flag `ARENA_SYNC_PILOT=1` deliberately withholds the portrait and blocks welcome, vault, profile and logout operations. Outside this mode an explicitly requested private portrait uses eligible starts in the training calendar for identity, XP, medals and quests. `ARENA_WELCOME` separately controls durable summaries and choices. Do not enable retention or sharing by inference. The candidate must use fresh consent and a verified registered purpose. Never switch modes under an existing grant.
6. Before external testing, verify the operator name, private contact channel, lawful basis, processor terms, transfer safeguards and backup cycle for the notice. Do not publish guessed contact details. Keep test credentials private. Record the authenticated test result and verify account isolation, revocation, actual CPU and erasure.

## Proposed description for Hevy

Hevy Arena is an independent companion for people who already log workouts in Hevy. We are testing a private read-only connection that displays the connected person's sync status and workout count. Our candidate derives a private, changing training personality, XP, awards, weekly events, historical cards and comparisons. We request permission for this purpose before release. Local evaluation has included a consenting owner snapshot. No provider data is shared publicly, used for cross-user analytics or sent to an AI service.

We request permission to read workouts, their changes and individual workouts after signed creation notifications. We use OAuth, never write workouts and do not provide a replacement tracker. Our registered app also lists read-exercise and read-profile. We do not call those extra endpoints. Please confirm how we can narrow the existing registration to read-workout without replacing the app and how reviewers and Labs judges can use their own accounts.

Cloudflare hosts the application and processes requests. D1 stores session, account and workout digests, timestamps, a proposed nullable eligibility flag, cursors and encrypted OAuth credentials. A webhook ID is encrypted for retrieval. Temporary change rows are removed when a pass commits. We do not persist workout titles, notes, profile photos or raw responses. Disconnecting in Arena deletes the connection and dependent active rows. Hevy authorization can also be revoked in Apps and AI plugins. Remote revocation is detected on rejected API access or renewal. In the pilot sessions expire after 24 hours and the next successful scheduled cleanup removes expired data.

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

## Separate written decisions requested from Hevy

Please confirm the following scopes independently. Approval of the individual experience will not enable sharing.

1. Can we retain an eligibility flag for each workout under read-workout, process qualifying start times locally and display private, reconstructed milestones, certificates, event cosmetics and historical summaries? Please confirm history limits by plan, account restrictions and review access for competition judges.
2. May we derive minimal per-template totals, equipment and muscle metadata, duration and matched performance summaries for the account holder only? Please specify permitted retention and required scopes.
3. Is private friend discovery through expiring invitations allowed with explicit acceptance and revocable profile visibility? May opted-in participants see capped weekly points, progress, team contributions, challenge outcomes, rematches, social awards and friends-only standings? Which restrictions govern multi-user aggregation and withdrawal?
4. Independently, are community event totals, cooperative objectives, league seasons and global rankings permitted? Please specify restrictions by audience and whether any activity is prohibited even with participant consent.
5. May Arena issue private revocable achievement receipts? With separate recipient authorization, may a random code or QR show a chosen display name, achievement, issue date and validity without workout details? The receipt confirms issuance by Arena only. Are private downloads and user-directed card sharing permitted?

All shared services remain disabled. We will not expose scores, public profiles or verification until the corresponding permissions, deletion policy and user controls are in place.

## Future partnership proposal only

Potential collaborations include Hevy Pro rewards, gym membership, supplement and equipment discounts or vouchers, sponsored challenges and professionally developed training programs. None are currently available. Any proposal needs separate commercial, safety, fulfillment and privacy review.

## Owner submission

Open [Hevy Developer Apps](https://developers.hevy.com/apps), select Hevy Arena and choose Apply for review. Use the description above and include the five separate questions. Attach synthetic screenshots only. Supply the actual controller contact, published privacy URL and working reviewer instructions. If the form cannot accept scope questions, send those through the portal support channel. Record the written response per scope in the roadmap.

## Optional relationship matching proposal

The [public API guide](https://help.hevyapp.com/hc/en-us/articles/44834585028375-How-to-Access-and-Use-the-Hevy-API) excludes friends and followers. No existing social grant is assumed. The independent Arena inbox uses separate aliases and browser identities with no workout access.

Would Hevy consider a narrowly scoped, optional mutual match service? We propose that Hevy compute mutual relationships only among people who have opted into Arena matching, and return short-lived pair-specific invitation handles. Neither participant's full contact list, follower count, email nor workout information would be disclosed. The match would only suggest an invitation. Each person must accept separately before the Arena relationship is created. Blocking and withdrawal would suppress future suggestions immediately. Disconnect would delete pending handles and their mappings. We would request separate written authorization and audience-specific consent for any subsequent shared challenge data.

Please confirm whether you would support this model, the required review, withdrawal and deletion callbacks, permitted retention window, and rate limits. Until then, Arena will use its own opt-in invitations and will not attempt to infer relationships.

### Requested API and permissions for review

The [OAuth response](https://developers.hevy.com/authentication) can include username and profile picture even with workout-only access. Arena does not publish or index these fields. We request separate written permission for exact verified username lookup between registered users. The owner must opt in to discovery and separately choose whether to display a picture. Please provide a way to confirm a rename, deletion, privacy change or withdrawal before returning a result. We will hide stale matches and invalidate outstanding invitations on withdrawal.

For automatic suggestions we request a separate read-only mutual-match scope, an authenticated paginated list of opaque invitation handles restricted to mutual opt-ins, expiry metadata and a single-use redemption operation that rechecks both parties' consent. Please return an indistinguishable unavailable outcome for hidden, unmatched and blocked accounts. A signed invalidation event for revoked grants, blocks and relationship changes would allow immediate cleanup. These are proposed capabilities only. No endpoint, scope or permission is assumed.

## Optional partnership discussion

Would Hevy be interested in sponsoring future cosmetic editions or optional partner benefits? We would first agree on eligibility, fulfillment, terms and privacy review. No participant data would go to commercial partners without separate permission. Nothing is promised or redeemable in the application.
