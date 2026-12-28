ALTER TABLE connections ADD COLUMN history_revision INTEGER NOT NULL DEFAULT 0;

CREATE TRIGGER history_insert AFTER INSERT ON activity BEGIN
  UPDATE connections SET history_revision=history_revision+1 WHERE session=NEW.session;
END;
CREATE TRIGGER history_delete AFTER DELETE ON activity BEGIN
  UPDATE connections SET history_revision=history_revision+1 WHERE session=OLD.session;
END;
CREATE TRIGGER history_update AFTER UPDATE ON activity BEGIN
  UPDATE connections SET history_revision=history_revision+1 WHERE session IN (OLD.session, NEW.session);
END;
