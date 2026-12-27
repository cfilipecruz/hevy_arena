-- Independent test identities. Never join these preferences to provider accounts.
ALTER TABLE social_people ADD COLUMN polling INTEGER NOT NULL DEFAULT 1 CHECK(polling IN (0,1));
ALTER TABLE social_people ADD COLUMN board_alerts INTEGER NOT NULL DEFAULT 1 CHECK(board_alerts IN (0,1));
