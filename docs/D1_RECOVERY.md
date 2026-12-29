# D1 migration and recovery

## Local candidate

Run the bundled Node 24 with `vitest run tests/recovery.test.ts --pool=threads`. This upgrades two synthetic accounts with an interrupted backfill, a staged deletion and a pending notification. It injects a failed delete, checks atomic rollback, retries and verifies isolation across private tables.

Use an empty ignored directory for a fresh local D1. From the project runtime run `wrangler d1 migrations apply DB --local --persist-to previews/recovery-fixture`. Inspect the migration ledger and run `PRAGMA foreign_key_check` and `PRAGMA quick_check` on that same local binding. The candidate through 0016 passed locally. Include 0016 before deploying the replay cursor update. Use 0014 and 0015 before enabling the count audit. An older in-flight page without a digest restarts on page one. Disabling count access restarts a staged list-only pass. No registration or production write is part of this exercise.

## Restricted release review

1. Confirm the target database, applied migrations, deployed revision, previous compatible build and recovery point with the owner. Stop for scope, quota, retention or migration approval if missing. Confirm deletions and expired grants can be replayed after restoration before allowing a restore.
2. Keep publication, private retention, social access and new opt-ins closed. Drain claims and scheduled writes before a reviewed cutover. Apply only approved forward migrations. The current Worker requires 0009 for the session evidence revision. Credential storage needs 0006. Audit, profiles and consented copies depend on 0008, 0010 and 0011 respectively. Keep 0012 synthetic only.
3. If an upgrade fails, keep access restricted. Compare the migration ledger with actual tables, indices, triggers and columns. Repair the failing migration in an isolated reproduction. Resume from the last committed version. Use a reviewed forward repair for partially applied schema changes.
4. For a Worker regression, restore the compatible prior build with opt-ins closed. Keep withdrawal, expiry and erasure working against every installed table. An older Worker unaware of saved credentials or preferences cannot handle deletion safely. Clear or migrate those records under the reviewed plan first.
5. For corruption, obtain approval for the specific recovery point before restoring. Quarantine recovered state. Purge expired, revoked or erased data and stale consent. Reject ambiguous grants and require a fresh connection. Never replay a consumed refresh grant or reopen publication from backup. If erasure cannot be proven, start from empty private state and reconnect with consent.
6. Confirm integrity, foreign keys, owner isolation, outstanding cursors, counts, event replay, revocation and cleanup on the restricted candidate. Check platform costs and the deployed revision before reopening a route. Live recovery and rollback rehearsal remain pending.
