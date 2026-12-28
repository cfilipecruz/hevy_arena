# Saving a private account

The Worker uses the existing DB binding and OAuth connection. The profile candidate is available on localhost port 3000. Release builds require the explicit `ARENA_PRIVATE_PROGRESS=1` binding and the existing owner invitation checks. Production deployment, migration and registration are separate owner decisions. The social test service has a different origin and identity.

## Authorization and consent

An authenticated session with a settled, revision-checked portrait receives a temporary UI generation and revision. Loading a missing profile returns 204. Creating one requires a positive action after bilingual disclosure. Commands require the session cookie, exact Origin, bounded JSON, matching generation, history revision and profile version. An undeclared award, forged score or client-selected owner cannot grant access. D1 binds each final mutation to the active account and settled-history predicate. Concurrent changes return a conflict and prompt a reload.

The first selected IANA zone defines the weekly calendar. Level thresholds reuse existing progression. Private inventory requires levels 2 and 4 for colours, successful distinct challenge weeks for a sticker and title, four event designs for the event collectible and four active weeks within a calendar quarter for a dated pass. Quarter placement uses the same Monday boundaries as the journal. Six through nine nominal active weeks are reduced by one above the first division. An entirely inactive period preserves division. Sparse activity of one or two active weeks drops one division. Results are private. Corrections can invalidate items and clear selections.

The archive rebuilds from authorized settled history, including edited or removed workouts. Stored completion evidence includes credited day counts and the completion day. A historical attempt can be replayed against the current week. The server limits objectives to one target per week and at most 520 retained weeks. Missed attempts stay in history. Permanent XP uses the existing day caps. Seasons and archived cards reflect the latest corrected history at the next settled read. A card uses the current display choices, eligible days, weekly XP, awards and last-week comparison. Download is an explicit private SVG action. There is no public file host.

## Profile updates

Migration 0009 stores the hashed owner key, zone, update time, monotonic version and a constrained JSON record. This contains cosmetics, earned inventory IDs, medal choices, tips, reactions, targets and completion counts, time-bucketed season results, a non-secret change stamp and derived level. No extra copies of raw workouts, notes, credentials, precise start times or third-party identities are added. The stamp identifies a connection generation, a settled revision and a local date. The Worker reuses the stored projection for cosmetic-only changes within that boundary. Calendar-dependent commands read the full settled history again. Future starts bypass the cache.

Showcase edits apply one slot at a time against the last committed version. A medal moved between featured slots vacates its old position. The server validates equipment against the settled inventory.

## Retention and deletion

Sign-out and atomic session replacement on reauthorization discard the old connection, token storage, detailed history and vault credentials. Explicitly retained progression is restored for that same account. Expiry removes session data on cleanup. An active provider rejection or disconnect triggers profile erasure. After expiry or voluntary sign-out there is no remote token to check for later revocation. Sign back in to manage or erase the profile. A provider revocation outside an active session requires an owner-supported erasure path before release. The [retention proposal](../HEVY_REVIEW.md) requires approval and operational verification. No automatic profile purge currently runs. Consent withdrawal removes the D1 profile immediately while connected. A downloaded file belongs to the user.

## Review and rollback

Apply migrations in order only to an authorized environment. The earlier Worker replaces connections by deleting a row. Its session replacement needs the expiry marker introduced here to preserve progress under migration 0009. Coordinate code and migration review. To disable new enrollment and reads, leave the feature switch off. Keep the authenticated erasure path available for any existing saved profiles. Review triggers and older Worker compatibility before rollback. Never drop populated tables as part of feature verification.

The local inbox adds client-selected alert preferences in migration 0010. It has a separate 30-day identity and independent erasure. Approved private profiles never supply friend suggestions or athletic data to it.

Synthetic checks use local migrations and an in-memory SQLite fixture. Test deployment separately for Worker calendar behavior, D1 RETURNING semantics, long-history resource use, provider corrections and cross-device OAuth reauthorization. No production migration is part of these checks.
