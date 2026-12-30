-- Local-only, opt-in. The archive has no session cookie, raw code or activity rows.
CREATE TABLE retained_receipts (
  account TEXT NOT NULL,
  digest TEXT NOT NULL PRIMARY KEY,
  award TEXT NOT NULL,
  tier INTEGER NOT NULL CHECK(tier BETWEEN 0 AND 3),
  version INTEGER NOT NULL,
  earned INTEGER NOT NULL,
  issued INTEGER NOT NULL,
  evidence TEXT NOT NULL,
  zone TEXT NOT NULL,
  connected INTEGER NOT NULL,
  consented INTEGER NOT NULL DEFAULT (unixepoch()),
  retain_until INTEGER NOT NULL DEFAULT (unixepoch()+2592000),
  UNIQUE(account,award,tier)
) STRICT;
CREATE INDEX retained_expiry ON retained_receipts(retain_until);

-- A reconnect uses the same opaque owner and the calendar of the original evidence.
-- Replayed credentials are inaccessible until the new import is fully settled.
CREATE TRIGGER restore_private_receipts AFTER INSERT ON connections BEGIN
  DELETE FROM retained_receipts WHERE account=NEW.account AND retain_until<=unixepoch();
  INSERT INTO vault_limits(session,zone,minute,requests)
    SELECT NEW.session,zone,unixepoch()/60,0 FROM retained_receipts WHERE account=NEW.account LIMIT 1;
  INSERT INTO credentials(session,digest,award,tier,version,earned,issued,evidence)
    SELECT NEW.session,digest,award,tier,version,earned,issued,evidence FROM retained_receipts WHERE account=NEW.account;
END;

CREATE TRIGGER withdraw_private_receipt AFTER UPDATE OF status ON credentials
WHEN NEW.status IN ('revoked','corrected') BEGIN
  DELETE FROM retained_receipts WHERE digest=NEW.digest;
END;
