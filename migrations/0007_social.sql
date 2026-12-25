-- Independent local accounts. No FK, lookup or identifier from a Hevy table.
CREATE TABLE social_people (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  session_digest TEXT NOT NULL UNIQUE,
  expires INTEGER NOT NULL,
  discover INTEGER NOT NULL DEFAULT 0,
  badge INTEGER NOT NULL DEFAULT 0,
  invite_digest TEXT UNIQUE,
  invite_until INTEGER
);
CREATE INDEX social_expiry ON social_people(expires);
CREATE TABLE social_edges (
  sender TEXT NOT NULL REFERENCES social_people(id) ON DELETE CASCADE,
  recipient TEXT NOT NULL REFERENCES social_people(id) ON DELETE CASCADE,
  accepted INTEGER NOT NULL DEFAULT 0,
  via_code INTEGER NOT NULL DEFAULT 0,
  CHECK(sender <> recipient),
  PRIMARY KEY(sender,recipient)
);
CREATE UNIQUE INDEX social_pair ON social_edges(min(sender,recipient),max(sender,recipient));
CREATE INDEX social_receiver ON social_edges(recipient);
CREATE TABLE social_blocks (
  owner TEXT NOT NULL REFERENCES social_people(id) ON DELETE CASCADE,
  subject TEXT NOT NULL REFERENCES social_people(id) ON DELETE CASCADE,
  PRIMARY KEY(owner,subject)
);
CREATE INDEX social_blocked ON social_blocks(subject);
CREATE TABLE social_rounds (
  id TEXT PRIMARY KEY,
  host TEXT NOT NULL REFERENCES social_people(id) ON DELETE CASCADE,
  objective TEXT NOT NULL,
  started INTEGER NOT NULL,
  deadline INTEGER NOT NULL
);
CREATE INDEX social_host ON social_rounds(host);
CREATE TABLE social_seats (
  round_id TEXT NOT NULL REFERENCES social_rounds(id) ON DELETE CASCADE,
  member TEXT NOT NULL REFERENCES social_people(id) ON DELETE CASCADE,
  status TEXT NOT NULL CHECK(status IN ('waiting','joined','declined','done')),
  PRIMARY KEY(round_id,member)
);
CREATE INDEX social_member ON social_seats(member);
CREATE TRIGGER social_invited AFTER INSERT ON social_edges WHEN NEW.via_code=1 BEGIN
  UPDATE social_people SET invite_digest=NULL WHERE id=NEW.recipient;
END;
CREATE TRIGGER social_erased BEFORE DELETE ON social_people BEGIN
  DELETE FROM social_rounds WHERE id IN (SELECT round_id FROM social_seats WHERE member=OLD.id);
END;
CREATE TRIGGER social_block AFTER INSERT ON social_blocks BEGIN
  DELETE FROM social_edges WHERE (sender=NEW.owner AND recipient=NEW.subject)
    OR (sender=NEW.subject AND recipient=NEW.owner);
  DELETE FROM social_rounds WHERE id IN (SELECT a.round_id FROM social_seats a
    JOIN social_seats b ON a.round_id=b.round_id WHERE a.member=NEW.owner AND b.member=NEW.subject);
END;
CREATE TRIGGER social_remove AFTER DELETE ON social_edges BEGIN
  DELETE FROM social_rounds WHERE id IN (SELECT a.round_id FROM social_seats a
    JOIN social_seats b ON a.round_id=b.round_id WHERE a.member=OLD.sender AND b.member=OLD.recipient);
END;
CREATE VIEW social_contacts AS
  SELECT sender AS owner, recipient AS peer, accepted, 1 AS outgoing FROM social_edges
  UNION ALL SELECT recipient, sender, accepted, 0 FROM social_edges;
CREATE VIEW social_excluded AS
  SELECT owner, subject FROM social_blocks UNION ALL SELECT subject, owner FROM social_blocks;
CREATE TABLE social_limits (
  bucket TEXT PRIMARY KEY, attempts INTEGER NOT NULL, resets INTEGER NOT NULL
);
CREATE INDEX social_limit_expiry ON social_limits(resets);
