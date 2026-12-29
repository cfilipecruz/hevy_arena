# Owner-only eligibility and certificate audit

Migration 0006 is local candidate work. Apply to a local test DB only. Production access returns 404 unless the existing Worker receives ARENA_PRIVATE_VAULT=1 after review. Keep it unset until owner and Hevy authorization, updated disclosures, history count parity, CPU testing and the normal release check. No anonymous or third-party verification endpoint exists. Do not generate public QR links.

Authenticated Profile hosts the private verification form. Choose Check my awards to rebuild the earned list. Pick an earned stage and explicitly request a private certificate. Save the code immediately, then enter it under Verify code. Only this live session can check it. Revoke a code from its stage or valid verification result. A new code after revocation requires a new owner request.

## Evidence contract

- POST /api/auth/hevy/vault inherits the fixed origin, cookie and OAuth availability checks. Requests are same-origin JSON bodies up to 512 bytes. Twenty actions per UTC minute are allowed per live connection. No code in query strings, cookies, browser storage or logs.
- The Worker reads eligible starts from D1 only after a completed backfill and successful reconciliation, with no pending events, staging rows, busy claim or unknown eligibility. Migration 0009 tracks session revisions. The Worker reads eligible starts in pages of 2,048 and checks the revision again before issuing or correcting a receipt.
- First use locks the session to its supplied IANA timezone. That selection is user-controlled, and is displayed in the audit. Calendar days count once. Invalid and future starts are ignored. The first qualifying day for each rule version and tier determines its earned date. A day with a qualifying start before connection is historical, even if synced later.
- Five additional rules live only in the Worker. Only earned entries reach the owner. There are no locked hints, identifiers or totals for the other discoveries in the browser bundle. These rules never mint XP.
- Each requested stage gets its own random 256-bit code. D1 stores a digest, stage ID, version, tier, recipient session reference, first eligible day, issuance timestamp, status, active days at unlock, goal, attained value and historical flag. No raw workout records are returned. The private form confirms the current recipient by session, with no external identity disclosure.
- Existing credentials are rechecked on audit or verification. Changed evidence, dates or rule versions invalidate affected receipts. The owner may request a corrected receipt after refreshing. Revocation works even during sync. A unique partial index enforces one valid receipt per stage. Expiry disables access. Disconnect, session replacement or scheduled expiry cleanup cascades deletion of credentials and quota rows.
- The current pilot lasts at most 24 hours. There is no permanent or portable receipt. Arena confirms issuance according to its own rules only. Source data, physical performance and identity have no independent certification.

Tests use synthetic records and in-memory SQLite. They cover owner isolation, unavailable production, invalid origins, missing evidence, pending reconciliation, quota, opt-in, duplicate prevention, revocation, correction, erasure, localization calendars and hidden eligibility. These tests do not establish live CPU or audit the owner's private account.

## Local continuity candidate

Migration 0011 and ARENA_LOCAL_RETENTION=1 on localhost:3000 allow a separate 30-day choice after successful private verification. The default stays session-only. An opted-in owner keeps the original code. Arena retains the digest, account digest, stage metadata, minimal evidence, original connection time, consent timestamp, deadline and calendar zone. Reconnecting restores the previous entry for the same owner. Verification requires settled evidence and repeats eligibility evaluation. Correction or revocation removes the saved entry. Explicit disconnect and detected denial delete owner records. Scheduled cleanup removes expired copies.

Keep the migration local until notice, retention, withdrawal, restore and erasure reviews. Close new consents first for rollback. Existing owners can revoke before removing retained records. A reviewed rollback must erase retained copies and remove the two restoration and withdrawal triggers before removing the archive.
