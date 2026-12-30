-- Only the isolated, opt-in localhost inbox can read this table.
CREATE TABLE social_marks(
  owner TEXT PRIMARY KEY REFERENCES social_people(id) ON DELETE CASCADE,
  digest TEXT NOT NULL CHECK(length(digest)=64)
) STRICT;
