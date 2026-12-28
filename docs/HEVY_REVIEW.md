# Hevy Arena submission

Unsent. Copy only the text between the next two headings once the notice is published and reviewer access is approved.

## Message to Hevy

Subject — Hevy Arena | read-only pilot and seven independent permission decisions

Hevy Arena is an independent companion for existing Hevy users. Our invitation-only pilot displays sync status and workout count. May we use read-workout OAuth for paginated history, changes and individual workouts after signed creation notifications? Please explain how to remove unused read-exercise and read-profile permissions from the existing registration, confirm plan and history limits and provide independent reviewer and Labs judge access instructions.

Cloudflare Workers Free and D1 process hashed account, workout and session identifiers, start times, sync cursors, encrypted credentials and temporary encrypted event identifiers. We clear temporary reconciliation rows on commit. We discard raw responses, titles, notes and photos. We never write workouts, sell data, train AI or provide a substitute tracker. Local testing included a consenting owner snapshot. The pilot caps sessions at 24 hours with cleanup targeted within 24 hours of expiry. Free D1 recovery covers seven days. We require deletion replay before reopening.

Please answer each item separately in writing, specifying minimum scopes, allowed fields, retention, withdrawal requirements and any prohibited uses. Each feature requires its own clearance before activation.

1. Persistent progression. May we derive per-workout eligibility from minimal set evidence and use it with start times to reconstruct a private personality, XP, milestones, weekly events, historical cards and comparisons? May separately consenting users retain a hashed account key, time zone, preferences, reactions, plans, challenge dates and outcomes, divisions, day totals, earned identifiers and last profile visit across sign-out and devices? We propose 12 months from the last successful authenticated profile view or save to support a return across annual seasons. We will assess whether a shorter interval suffices. Training inactivity never causes deletion or permanent XP loss. Automatic profile deletion is disabled. May users download private SVG cards locally?
2. Exercise intelligence. May we calculate per-exercise counts, equipment, muscles, duration and matched performance trends privately for one user? Which template endpoints and scopes are necessary? May we keep only derived results during the session and discard raw sets immediately?
3. Certificates. May we issue private achievement certificates and revocable receipts? Separately, may a user explicitly authorize a recipient to check an expiring random code showing only a selected alias, award, date and validity? This attests to Arena issuance alone.
4. Friends. May users exchange expiring invites, accept mutually, opt into alias visibility and block or withdraw? May Hevy supply opaque mutual opt-in handles without exposing contact lists? Please specify permitted lookup and invalidation mechanisms.
5. Private challenges. May consenting friends share capped points, completion status, results and rematches with accepted participants only, without underlying workouts?
6. Cooperative objectives. May consenting teammates contribute capped points to a shared goal and see team totals and individual contributions? Please decide separately whether community-wide aggregates are allowed.
7. Seasonal rankings. May opted-in friends see seasonal points and rank with immediate withdrawal? Please issue a separate decision on wider leagues or global rankings and specify aggregation restrictions.

Sign-out removes the connection and workout evidence. Users may erase saved progress or disconnect and erase. Detected active revocation deletes progress. After sign-out we cannot detect later revocation through the old credentials. Can you provide signed revocation and deletion events plus a trusted way to verify ownership and deletion intent against the immutable user ID for disconnected requests? We propose acknowledgement within two business days and completion within seven days of verification. Please specify any shorter limits and reauthorization requirements.

Privacy notice in English and Portuguese: https://hevy-arena.fromfilipecruz.workers.dev/privacy and https://hevy-arena.fromfilipecruz.workers.dev/privacy/pt-PT

## Owner controls and retention
| Data | Current candidate | Proposed release limit |
|---|---|---|
| Connection, encrypted credentials, workout evidence and private vault | Sign-out or replacement clears the old session. Expiry blocks access at 24 hours with cleanup on the next successful scheduled run. | Keep the 24-hour session cap. Verify cleanup within 24 hours of expiry and alert the owner on failures. |
| Optional account profile | Authenticated profile access refreshes a separate clock. Purge is unwired. | Subject to Hevy and documented necessity, erase after 12 calendar months without a successful authenticated profile visit. Permit a return across annual seasons. Training breaks never trigger deletion or permanent XP loss. Provide expiry notice before consent. |
| Erasure | Forget removes saved progress while connected. Disconnect removes both. Detected active revocation removes the profile. | Delete active records immediately on withdrawal. Provide a verified owner contact route for disconnected users, acknowledge within two business days and complete verified requests within seven days. |
| Recovery copies and exports | D1 Time Travel offers 7 days on Free and 30 on Paid. Downloaded cards remain on the device. | Stay on Workers Free with seven-day Time Travel, restrict restore access and replay deletions before reopening. Confirm actual support before publishing a guarantee. |

The owner approved 24-hour pilot sessions and cleanup within 24 hours after expiry. Other limits remain proposals. Require owner acceptance, implementation and verification before activation. A user who signs out must reconnect to use in-app erasure. Revoking only in Hevy after sign-out cannot notify Arena through an expired session. Publish the controller contact and alternative erasure instructions before inviting testers.

## Owner decision before release

1. Name the controller and publish a monitored erasure address and bilingual notice. Include the checklist below, voluntary consent and withdrawal, data categories and sources, rights and complaints, correction of inferred awards, disconnected revocation gap and device exports. Confirm the applicable terms and any shorter mandatory deadlines first.
2. Justify 12 months against shorter alternatives and document necessity, proportionality and cost on Free. Short sessions limit credential exposure. Require daily cleanup monitoring. A 12-month profile clock counts successful authenticated profile views and saves, including unchanged views, irrespective of workout dates. Existing rows start at migration. Keep automatic purge disconnected pending separate approval, scheduling and capacity checks.
3. Check the actual plan against [D1 limits](https://developers.cloudflare.com/d1/platform/limits/). Time Travel is database recovery. Confirm physical expiry and any additional copies with Cloudflare. Require a restricted deletion register covering the recovery window and rehearse replay in isolation before restoring service. Block restores until replay is verified.
4. Rehearse the procedure below, complete the reviewer checklist and submit the message above only after explicit approval. Obtain written Hevy confirmation including disconnected verification and revocation support. Record the response and approve release separately after live checks and reviewed merge.

### Disconnected requests

Direct users to reconnect with the same account and choose Disconnect and erase, or contact the published address without sending credentials or training records. Acknowledge within two business days. Give the same response regardless of account existence.

For assisted requests require authenticated Hevy support confirmation binding a fresh single-use case reference to the immutable provider user ID and explicit deletion intent. Verify through an independently opened provider channel. Reject names, email alone, screenshots and supplied digests. This support route is unconfirmed. Escalate unresolved identity to the controller and keep assisted release blocked until verified.

Stop before any lookup if proof is missing, expired, reused or cannot be independently confirmed. Require a second authorized check of the case and target. The operator SQL assumes verification and cannot authenticate a claimant. Keep this route blocked pending confirmation from Hevy. Within seven days of verification, a restricted operator derives lowercase SHA-256 hex of UTF-8 'hevy:' followed by the exact verified ID locally. In a restricted parameterized D1 session bind account to that digest and version to the current private_progress version checked for that account. Execute [erasure.sql](../erasure.sql) once. Never interpolate input or log parameters. An active connection requires authenticated disconnect. On zero rows recheck privately for absence or changed consent and require renewed verification for changed consent. Confirm absence before closing. Record case outcome and date, discard identity evidence, restrict recovery replay data and notify the verified requester. Revoke separately in Hevy.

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

## Owner inputs and submission

Provide the public controller name and establishment, monitored rights mailbox, applicable jurisdiction, DPO or representative if required, confirmed pilot lawful basis and any explicit health-data condition. Confirm Cloudflare processing locations, safeguards, how to obtain copies, additional exports, support records and their retention. Supply approved English and Portuguese statements covering transfers, legal basis, applicable DPO details, processing records, complaint channels and retention. Replace the proposed consent text if the confirmed basis differs. Configure PRIVACY_CONTROLLER, PRIVACY_EMAIL, PRIVACY_TRANSFERS and PRIVACY_TRANSFERS_PT as public Worker text settings after review. Confirm the proposed domain, Free subscription, D1 eligibility and reviewer access. Review [GDPR Articles 9 and 13–14](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32016R0679) as applicable. Keep the notice in review until verified.

Approve publication separately. Verify both anonymous URLs, provide synthetic screenshots and the approved walkthrough. After submission approval open [Hevy Developer Apps](https://developers.hevy.com/apps) → Hevy Arena → Apply for review. Send overflow questions through authenticated support. Record each response and date. Require separate owner activation and release decisions.

## Recovery rehearsal

[Cloudflare Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/) documents seven days of point-in-time recovery for Workers Free. This limits accessible history, without guaranteeing physical destruction. Confirm dashboard plan and database support before relying on it. Keep within Free quotas.

The synthetic SQLite test uses two independent in-memory databases. It snapshots two opted-in profiles, expires sessions, executes verified-case SQL on one synthetic identity and builds a survivor list from the independent current state. The restored copy discards connections and OAuth states before replaying [recovery.sql](../recovery.sql). Only an exact surviving account and version may return. Repeating replay is safe. Changed versions are excluded.

For a real incident block all traffic, jobs and writes before recovery. Never expose a raw restore. Preserve independently verified current consent and deletion evidence outside the rollback boundary, access restricted for the recoverable interval. If evidence is incomplete keep service closed. Validate ownership independently before operator erasure, even during recovery. Use an isolated copy, invalidate all sessions and dependent rows, discard unrelated social identities and stale invites, then apply a complete bound survivor list once per isolated dataset. Never use partial batches as complete lists. Verify every survivor, withdrawal, expiry and dependent table before reopening. Destroy temporary copies. Remote recovery, an independent register, provider verification and operator access controls require separate validation before release.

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
