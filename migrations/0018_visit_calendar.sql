-- Use the acknowledged calendar after travel. Legacy accounts choose on their
-- next acknowledgment, without resetting introductory or motion preferences.
ALTER TABLE account_visits ADD COLUMN zone TEXT
  CHECK(zone IS NULL OR length(zone) BETWEEN 1 AND 64);
