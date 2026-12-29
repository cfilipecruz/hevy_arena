-- One session-scoped digest for the last accepted page, never the source list.
ALTER TABLE import_audits ADD COLUMN boundary TEXT CHECK(boundary IS NULL OR length(boundary)=64);
