-- Isolated candidate only. Never include in the pilot migration set.
-- Empty until the authorized owner is provisioned after review.
CREATE TABLE travel_owner (
  singleton INTEGER PRIMARY KEY CHECK(singleton=1),
  account TEXT NOT NULL CHECK(length(account)=64 AND account NOT GLOB '*[^0-9a-f]*'),
  enabled INTEGER NOT NULL DEFAULT 0 CHECK(enabled IN (0,1))
) STRICT;
