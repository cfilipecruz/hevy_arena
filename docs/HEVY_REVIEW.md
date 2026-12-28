# Hevy integration review preparation

Owner review draft. Unsent. Submit only the private request through the existing app after the checklist passes. All optional expansions below require independent written decisions. Keep the invitation-only pilot restricted.

## Proposed description for Hevy

Hevy Arena is an independent companion for people who already log workouts in Hevy. We are testing a private read-only connection that displays the connected person's sync status and workout count. Our candidate derives a private, changing training personality, XP, awards, weekly events, historical cards and comparisons. We request permission for this purpose before release. Local evaluation has included a consenting owner snapshot. No provider data is shared publicly, used for cross-user analytics or sent to an AI service.

We request permission to read workouts, their changes and individual workouts after signed creation notifications. We use OAuth, never write workouts and do not provide a replacement tracker. Our registered app also lists read-exercise and read-profile. We do not call those extra endpoints. Please confirm how we can narrow the existing registration to read-workout without replacing the app and how reviewers and Labs judges can use their own accounts.

Cloudflare hosts the application and processes requests. D1 stores session, account and workout digests, timestamps, a proposed nullable eligibility flag, cursors and encrypted OAuth credentials. A webhook ID is encrypted for retrieval. Temporary change rows are removed when a pass commits. We do not persist workout titles, notes, profile photos or raw responses. Disconnecting in Arena deletes the connection and dependent active rows. Hevy authorization can also be revoked in Apps and AI plugins. Remote revocation is detected on rejected API access or renewal. In the pilot sessions expire after 24 hours and the next successful scheduled cleanup removes expired data.

### Additional private permission requested before activation

May a connected person separately authorize saving a private profile under their provider account digest? The D1 candidate stores the first calendar zone, selected items, private reactions, weekly plans, replay origins, discovery prompts, dated challenge targets and completions, training-day counts, divisions and earned item identifiers. Sign-out deletes the connection and workout rows. Opted-in progress survives session expiry and device changes. Users can erase it directly, disconnect and erase, or sign back in to manage it. Active detected revocation erases saved progress. While disconnected the service lacks a credential to detect later remote revocation. Please confirm acceptable retention, reauthorization, deletion callbacks and owner-assisted erasure for disconnected users.

Please also review private on-device SVG downloads from weekly totals and the weekday calendar. The download requires a deliberate click. There is no public upload, address book import or relationship lookup. The permission boundary for additional exercise evidence is disconnected from the importer. [Storage details and correction rules](reference/PRIVATE_PROGRESS.md).

### Retention proposal for owner and Hevy review

Please confirm whether you permit the following schedule and how to receive revocation and deletion events after disconnect.

| Data | Current candidate | Proposed release limit |
|---|---|---|
| Connection, encrypted credentials, workout evidence and private vault | Sign-out or replacement clears the old session. Expiry blocks access at 24 hours with cleanup on the next successful scheduled run. | Keep the 24-hour session cap. Verify cleanup within 24 hours of expiry and alert the owner on failures. |
| Optional account profile | Retained until erased, including across sign-out. No automatic inactivity purge. | Erase after 90 days without a successful authenticated profile visit. Track visits separately before enforcement because the current update timestamp measures changes. Provide expiry notice before consent. |
| Erasure | Forget removes saved progress while connected. Disconnect removes both. Detected active revocation removes the profile. | Delete active records immediately on withdrawal. Provide a verified owner contact route for disconnected users, acknowledge within two business days and complete verified requests within seven days. |
| Recovery copies and exports | Provider recovery lifetime unconfirmed. Downloaded cards remain on the device. | Seek a maximum 30-day recovery window, restrict restore access and replay deletions before reopening. Confirm actual support before publishing a guarantee. |

These are proposed limits. Require owner acceptance, implementation and verification before activation. A user who signs out must reconnect to use in-app erasure. Revoking only in Hevy after sign-out cannot notify Arena through an expired session. Publish the controller contact and alternative erasure instructions before inviting testers.

## Reviewer walkthrough once access is approved

1. Open a freshly issued private invitation. Check the disclosure and switch between English and Portuguese. Use your own account. Never send tokens, passwords or callback links.
2. Decline once with a separate invitation. Confirm no session starts. With another invitation, authorize and verify the workout count after the paged import. Reload and verify persistence.
3. Save a normal workout in Hevy. Verify one new record. Edit its start time, check the change during reconciliation, then remove the test entry if appropriate. Verify that only the matching activity disappears.
4. With separate approval, enable private saves. Select an earned reward and a challenge, sign out, reconnect with the same account on a fresh browser and wait for reconciliation. Confirm the saved choices and original calendar. Delete saved progress and confirm the connection remains.
5. Choose Disconnect and erase data. Verify anonymous status after reload and remove the authorization in Hevy. Separately test revocation from Hevy first with an authorized test account.

## Release checklist

- Confirm the actual portal form, scope reduction, tester access and development limit with Hevy. Do not send the owner’s invitation. Judges require independent access under the [Labs rules](https://www.hevyapp.com/labs/rules/).
- Provide the controller identity, contact, published privacy URL, purposes, lawful basis, applicable sensitive-data condition, processors, transfer safeguards, backup retention, restoration and deletion procedures. Review the [terms](https://developers.hevy.com/terms) before submitting.
- Real creation, historical sync, token renewal and deletion reconciliation passed. Synthetic tests cover editing, authorization failures, local erasure and rollback. Real edit, revocation, erasure and expiry still require independent confirmation. Do not revoke the active owner session for QA.
- Confirm what minimal set evidence can be processed and retained for progression. Update disclosures and submit material changes before activation. Sharing and leaderboards require explicit separate approval.
- Submit through Hevy Arena → Apply for review with current screenshots, a working reviewer flow and the privacy URL. Record the decision, permitted scope and date. Competition entry is a separate step.

## Scope boundaries for the owner

Include question 1 with the private submission. Hold questions 2 through 5 for separate requests. Approval of the individual experience will not enable sharing.

1. Can we retain an eligibility flag for each workout under read-workout, process qualifying start times locally and display private, reconstructed milestones, certificates, event cosmetics and historical summaries? Please confirm history limits by plan, account restrictions and review access for competition judges.
2. May we derive minimal per-template totals, equipment and muscle metadata, duration and matched performance summaries for the account holder only? Please specify permitted retention and required scopes.
3. Is private friend discovery through expiring invitations allowed with explicit acceptance and revocable profile visibility? May opted-in participants see capped weekly points, progress, team contributions, challenge outcomes, rematches, social awards and friends-only standings? Which restrictions govern multi-user aggregation and withdrawal?
4. Independently, are community event totals, cooperative objectives, league seasons and global rankings permitted? Please specify restrictions by audience and whether any activity is prohibited even with participant consent.
5. May Arena issue private revocable achievement receipts? With separate recipient authorization, may a random code or QR show a chosen display name, achievement, issue date and validity without workout details? The receipt confirms issuance by Arena only. Are private downloads and user-directed card sharing permitted?

All shared services remain disabled. We will not expose scores, public profiles or verification until the corresponding permissions, deletion policy and user controls are in place.

## Owner submission

Open [Hevy Developer Apps](https://developers.hevy.com/apps), select Hevy Arena and choose Apply for review. Use the description above and include the private request, retention proposal and question 1. Attach synthetic screenshots only. Supply the actual controller contact, published privacy URL and working reviewer instructions. If the form cannot accept scope questions, send those through the portal support channel. Record the written response per scope in the roadmap.

## Internal appendix for future review only

Exclude the following proposals from the private submission.

### Future partnership proposal only

Potential collaborations include Hevy Pro rewards, gym membership, supplement and equipment discounts or vouchers, sponsored challenges and professionally developed training programs. None are currently available. Any proposal needs separate commercial, safety, fulfillment and privacy review.

## Optional relationship matching proposal

The [public API guide](https://help.hevyapp.com/hc/en-us/articles/44834585028375-How-to-Access-and-Use-the-Hevy-API) excludes friends and followers. No existing social grant is assumed. The independent Arena inbox uses separate aliases and browser identities with no workout access.

Would Hevy consider a narrowly scoped, optional mutual match service? We propose that Hevy compute mutual relationships only among people who have opted into Arena matching, and return short-lived pair-specific invitation handles. Neither participant's full contact list, follower count, email nor workout information would be disclosed. The match would only suggest an invitation. Each person must accept separately before the Arena relationship is created. Blocking and withdrawal would suppress future suggestions immediately. Disconnect would delete pending handles and their mappings. We would request separate written authorization and audience-specific consent for any subsequent shared challenge data.

Please confirm whether you would support this model, the required review, withdrawal and deletion callbacks, permitted retention window, and rate limits. Until then, Arena will use its own opt-in invitations and will not attempt to infer relationships.

### Requested API and permissions for review

The [OAuth response](https://developers.hevy.com/authentication) can include username and profile picture even with workout-only access. Arena does not publish or index these fields. We request separate written permission for exact verified username lookup between registered users. The owner must opt in to discovery and separately choose whether to display a picture. Please provide a way to confirm a rename, deletion, privacy change or withdrawal before returning a result. We will hide stale matches and invalidate outstanding invitations on withdrawal.

For automatic suggestions we request a separate read-only mutual-match scope, an authenticated paginated list of opaque invitation handles restricted to mutual opt-ins, expiry metadata and a single-use redemption operation that rechecks both parties' consent. Please return an indistinguishable unavailable outcome for hidden, unmatched and blocked accounts. A signed invalidation event for revoked grants, blocks and relationship changes would allow immediate cleanup. These are proposed capabilities only. No endpoint, scope or permission is assumed.

## Optional partnership discussion

Would Hevy be interested in sponsoring future cosmetic editions or optional partner benefits? We would first agree on eligibility, fulfillment, terms and privacy review. No participant data would go to commercial partners without separate permission. Nothing is promised or redeemable in the application.
