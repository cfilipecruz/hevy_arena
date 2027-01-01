-- Keep the original language for older clients and existing opt-ins.
ALTER TABLE private_profiles ADD COLUMN locale TEXT
  CHECK(locale IS NULL OR locale IN ('pt-BR','es','fr','de'));
