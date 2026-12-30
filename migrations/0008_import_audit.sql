-- Local candidate only. Session deletion removes interrupted imports too.
CREATE TABLE import_audits (
  session TEXT PRIMARY KEY NOT NULL REFERENCES connections(session) ON DELETE CASCADE,
  expected INTEGER NOT NULL CHECK(expected >= 0)
) STRICT;

CREATE TABLE import_starts (
  session TEXT NOT NULL REFERENCES import_audits(session) ON DELETE CASCADE,
  workout TEXT NOT NULL,
  started INTEGER NOT NULL,
  eligible INTEGER CHECK(eligible IN (0,1)),
  PRIMARY KEY(session, workout)
) STRICT;
