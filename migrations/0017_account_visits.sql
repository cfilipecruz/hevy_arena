-- Restricted candidate only. Survives replacement of the 24-hour session.
-- No provider identity, workout identifier, title, raw timestamp list or social data.
CREATE TABLE account_visits (
  account TEXT PRIMARY KEY NOT NULL,
  version INTEGER NOT NULL CHECK(version>0),
  acknowledged INTEGER NOT NULL,
  welcome INTEGER NOT NULL CHECK(welcome IN (0,1)),
  summary INTEGER NOT NULL CHECK(summary IN (0,1)),
  celebrate INTEGER NOT NULL CHECK(celebrate IN (0,1)),
  snapshot TEXT CHECK(snapshot IS NULL OR (json_valid(snapshot) AND length(snapshot)<=8192))
) STRICT;

-- Revocation and explicit erasure already remove the owner's profile in the same
-- D1 transaction. Ordinary expiry and OAuth reconnection only drop the session.
CREATE TRIGGER forget_account_visit AFTER DELETE ON connections
WHEN OLD.expires=0 OR OLD.credentials='' BEGIN
  DELETE FROM account_visits WHERE account=OLD.account;
END;
