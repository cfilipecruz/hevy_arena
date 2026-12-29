-- One digest per active change pass. Older unverified cursors restart on use.
ALTER TABLE connections ADD COLUMN events_boundary TEXT
  CHECK(events_boundary IS NULL OR length(events_boundary)=64);
