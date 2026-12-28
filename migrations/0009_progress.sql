-- Account preferences require consent and survive replacement of a short-lived connection.
CREATE TABLE private_progress (
  account TEXT PRIMARY KEY NOT NULL,
  version INTEGER NOT NULL CHECK(version>0),
  zone TEXT NOT NULL,
  state TEXT NOT NULL CHECK(json_valid(state) AND length(state)<=100000),
  updated INTEGER NOT NULL
) STRICT;

-- Non-secret UI generation. Never send the account or session digest to the browser.
ALTER TABLE connections ADD COLUMN generation TEXT NOT NULL DEFAULT '';
UPDATE connections SET generation=lower(hex(randomblob(16)));
CREATE TRIGGER connection_generation AFTER INSERT ON connections BEGIN
  UPDATE connections SET generation=lower(hex(randomblob(16))) WHERE session=NEW.session;
END;

-- Only an ordinary expiry, deliberate sign-out or atomic OAuth replacement retains progress.
CREATE TRIGGER erase_arena BEFORE DELETE ON connections WHEN OLD.expires>unixepoch() BEGIN
  DELETE FROM private_progress WHERE account=OLD.account;
END;
