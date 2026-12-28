-- Only in isolation. Bind a verified, complete independent manifest of surviving
-- account/version pairs as JSON. Never derive it from the restored database.
DELETE FROM private_progress
WHERE NOT EXISTS (
  SELECT 1 FROM json_each(CASE WHEN json_type(:survivors)='array' THEN :survivors ELSE 'invalid' END) AS entry
  WHERE json_extract(entry.value,'$.account')=private_progress.account
    AND json_extract(entry.value,'$.version')=private_progress.version
);
