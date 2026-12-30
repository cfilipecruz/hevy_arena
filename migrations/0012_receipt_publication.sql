-- Local synthetic validation only. A publication is scoped to one owner receipt.
CREATE TABLE receipt_publications (
  digest TEXT NOT NULL PRIMARY KEY REFERENCES credentials(digest) ON DELETE CASCADE,
  lookup TEXT NOT NULL UNIQUE CHECK(length(lookup)=64),
  alias TEXT NOT NULL,
  consented INTEGER NOT NULL DEFAULT (unixepoch()),
  withdrawn INTEGER,
  CHECK(withdrawn IS NULL OR withdrawn>=consented)
) STRICT;

CREATE TABLE lookup_quota (
  slot INTEGER PRIMARY KEY CHECK(slot=1),
  minute INTEGER NOT NULL,
  requests INTEGER NOT NULL
) STRICT;
