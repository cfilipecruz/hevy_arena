-- Restricted operator use only after independent ownership verification.
DELETE FROM private_progress
WHERE account = :account AND version = :version
  AND NOT EXISTS (
    SELECT 1 FROM connections WHERE account = :account AND expires > unixepoch()
  )
RETURNING 1 AS removed;
