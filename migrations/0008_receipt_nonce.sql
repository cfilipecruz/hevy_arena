-- Legacy digest-only receipts remain verifiable until revoked or expired.
ALTER TABLE credentials ADD COLUMN nonce TEXT CHECK(nonce IS NULL OR length(nonce)=64);
