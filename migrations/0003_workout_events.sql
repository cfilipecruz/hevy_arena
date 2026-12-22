CREATE TABLE workout_events (
  session TEXT NOT NULL REFERENCES connections(session) ON DELETE CASCADE,
  workout TEXT NOT NULL,
  encrypted_id TEXT NOT NULL,
  due INTEGER NOT NULL DEFAULT (unixepoch()),
  attempts INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (session, workout)
) STRICT;

CREATE INDEX workout_events_due ON workout_events(session, due);
