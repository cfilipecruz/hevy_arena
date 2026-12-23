ALTER TABLE connections ADD COLUMN events_since INTEGER NOT NULL DEFAULT 0;
ALTER TABLE connections ADD COLUMN events_page INTEGER NOT NULL DEFAULT 1;
ALTER TABLE connections ADD COLUMN events_started INTEGER NOT NULL DEFAULT 0;
ALTER TABLE connections ADD COLUMN events_due INTEGER NOT NULL DEFAULT 0;

-- Stage only the latest change per workout. NULL represents an explicit deletion.
CREATE TABLE activity_changes (
  session TEXT NOT NULL REFERENCES connections(session) ON DELETE CASCADE,
  workout TEXT NOT NULL,
  started INTEGER,
  PRIMARY KEY (session, workout)
) STRICT;
