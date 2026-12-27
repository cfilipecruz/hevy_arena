# Private history

Use the session and workout primary key for stable pagination. A count alone misses edits that preserve the row count. Migration 0008 increments the owner's revision on activity mutations so the Worker can reject mixed snapshots without binding an entire history to a credential query. Measure the extra D1 writes during sync before release.
