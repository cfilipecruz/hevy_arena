-- Keep the private import label tied to the grant used for each stage.
-- Issued credentials still cascade with the session. No additional workouts.
ALTER TABLE credentials ADD COLUMN connected INTEGER;
UPDATE credentials SET connected=COALESCE(
  (SELECT connected FROM retained_receipts WHERE digest=credentials.digest),
  (SELECT expires-86400 FROM connections WHERE session=credentials.session)
);
DROP TRIGGER restore_private_receipts;
CREATE TRIGGER restore_private_receipts AFTER INSERT ON connections BEGIN
  DELETE FROM retained_receipts WHERE account=NEW.account AND retain_until<=unixepoch();
  INSERT INTO vault_limits(session,zone,minute,requests)
    SELECT NEW.session,zone,unixepoch()/60,0 FROM retained_receipts WHERE account=NEW.account LIMIT 1;
  INSERT INTO credentials(session,digest,award,tier,version,earned,issued,evidence,connected)
    SELECT NEW.session,digest,award,tier,version,earned,issued,evidence,connected FROM retained_receipts WHERE account=NEW.account;
END;
