-- Withdrawal of a workout supersedes delayed creation notices in this session.
CREATE TABLE deleted_starts (
  session TEXT NOT NULL REFERENCES connections(session) ON DELETE CASCADE,
  workout TEXT NOT NULL,
  PRIMARY KEY(session,workout)
) STRICT;

CREATE TRIGGER skip_deleted_creations BEFORE INSERT ON workout_events
WHEN EXISTS (SELECT 1 FROM deleted_starts WHERE session=NEW.session AND workout=NEW.workout)
BEGIN
  SELECT RAISE(IGNORE);
END;
