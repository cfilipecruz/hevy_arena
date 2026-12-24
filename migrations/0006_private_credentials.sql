-- Session-scoped, owner-only. No code, access token or raw workout is copied here.
CREATE TABLE vault_limits (
  session TEXT PRIMARY KEY NOT NULL REFERENCES connections(session) ON DELETE CASCADE,
  zone TEXT NOT NULL,
  minute INTEGER NOT NULL,
  requests INTEGER NOT NULL
) STRICT;
CREATE TABLE credentials (
  session TEXT NOT NULL REFERENCES connections(session) ON DELETE CASCADE,
  digest TEXT PRIMARY KEY NOT NULL,
  award TEXT NOT NULL,
  tier INTEGER NOT NULL CHECK(tier BETWEEN 0 AND 3),
  version INTEGER NOT NULL,
  earned INTEGER NOT NULL,
  issued INTEGER NOT NULL DEFAULT (unixepoch()),
  evidence TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'valid' CHECK(status IN ('valid','revoked','corrected'))
) STRICT;
CREATE UNIQUE INDEX one_active_receipt ON credentials(session,award,tier) WHERE status='valid';
CREATE INDEX owner_credentials ON credentials(session,status);
