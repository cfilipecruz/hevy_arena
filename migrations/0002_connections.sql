CREATE TABLE connections (
  account TEXT PRIMARY KEY NOT NULL,
  session TEXT UNIQUE NOT NULL,
  credentials TEXT NOT NULL,
  refresh_at INTEGER NOT NULL,
  expires INTEGER NOT NULL,
  page INTEGER NOT NULL DEFAULT 1,
  busy_until INTEGER NOT NULL DEFAULT 0,
  checked_at INTEGER NOT NULL DEFAULT 0
) STRICT;

CREATE TABLE activity (
  session TEXT NOT NULL REFERENCES connections(session) ON DELETE CASCADE,
  workout TEXT NOT NULL,
  started INTEGER NOT NULL,
  PRIMARY KEY (session, workout)
) STRICT;
