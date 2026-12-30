-- A session-local revision guards reads spanning multiple D1 statements.
ALTER TABLE connections ADD COLUMN evidence_revision INTEGER NOT NULL DEFAULT 0;
CREATE TRIGGER evidence_insert AFTER INSERT ON activity BEGIN
  UPDATE connections SET evidence_revision=evidence_revision+1 WHERE session=NEW.session;
END;
CREATE TRIGGER evidence_delete AFTER DELETE ON activity BEGIN
  UPDATE connections SET evidence_revision=evidence_revision+1 WHERE session=OLD.session;
END;
CREATE TRIGGER evidence_update AFTER UPDATE ON activity
WHEN OLD.started IS NOT NEW.started OR OLD.eligible IS NOT NEW.eligible
  OR OLD.workout<>NEW.workout OR OLD.session<>NEW.session
BEGIN
  UPDATE connections SET evidence_revision=evidence_revision+1 WHERE session IN (OLD.session,NEW.session);
END;
