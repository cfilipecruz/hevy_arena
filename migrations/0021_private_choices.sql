-- Removed with the account visit on disconnect or revocation.
ALTER TABLE account_visits ADD COLUMN choices TEXT NOT NULL DEFAULT '{}'
  CHECK(json_valid(choices) AND length(choices)<=8192);
