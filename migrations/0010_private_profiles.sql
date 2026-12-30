-- The linked session is disposable. Only explicit local opt-in creates a profile.
CREATE TABLE private_profiles (
  account TEXT PRIMARY KEY NOT NULL,
  handle TEXT UNIQUE NOT NULL DEFAULT (lower(hex(randomblob(16)))),
  language TEXT NOT NULL CHECK(language IN ('en','pt-PT')),
  guidance INTEGER NOT NULL CHECK(guidance IN (0,1)),
  consented INTEGER NOT NULL DEFAULT (unixepoch()),
  retain_until INTEGER NOT NULL DEFAULT (unixepoch()+2592000)
) STRICT;
CREATE INDEX profile_expiry ON private_profiles(retain_until);
