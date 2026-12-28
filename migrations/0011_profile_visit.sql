-- Existing consent gets a full grace period from migration.
ALTER TABLE private_progress ADD COLUMN last_visit INTEGER NOT NULL DEFAULT 0;
UPDATE private_progress SET last_visit=unixepoch();
CREATE INDEX progress_visit ON private_progress(last_visit);
