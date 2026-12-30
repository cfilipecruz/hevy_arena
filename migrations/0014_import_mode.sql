-- Version 0008 can already have an interrupted count pass at upgrade time.
ALTER TABLE connections ADD COLUMN import_mode TEXT NOT NULL DEFAULT 'direct'
  CHECK(import_mode IN ('direct','counted','replay'));
UPDATE connections SET import_mode='counted'
  WHERE session IN (SELECT session FROM import_audits);

CREATE TRIGGER mark_counted_import AFTER INSERT ON import_audits BEGIN
  UPDATE connections SET import_mode='counted' WHERE session=NEW.session;
END;
CREATE TRIGGER finish_staged_import AFTER DELETE ON import_audits BEGIN
  UPDATE connections SET import_mode='direct' WHERE session=OLD.session;
END;
