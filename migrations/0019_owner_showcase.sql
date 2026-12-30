-- Private presentation inherits its owner, retention deadline and erasure.
-- Only equipped system IDs. No name, free text, activity or workout times.
ALTER TABLE private_profiles ADD COLUMN showcase TEXT
  CHECK(showcase IS NULL OR (json_valid(showcase) AND json_array_length(showcase)=5 AND length(showcase)<=512));
