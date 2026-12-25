-- NULL means unknown. Never infer effort from an old start time.
ALTER TABLE activity ADD COLUMN eligible INTEGER CHECK (eligible IN (0,1));
ALTER TABLE activity_changes ADD COLUMN eligible INTEGER CHECK (eligible IN (0,1));
