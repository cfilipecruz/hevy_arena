CREATE TABLE oauth_states (
  state_digest TEXT PRIMARY KEY NOT NULL,
  expires_at INTEGER NOT NULL
) STRICT;

CREATE INDEX oauth_states_expiry ON oauth_states (expires_at);
