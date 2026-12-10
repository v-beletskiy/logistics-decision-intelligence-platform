ALTER TABLE decision_intelligence.optimizations
  DROP CONSTRAINT optimizations_input_version_check,
  ALTER COLUMN input_version TYPE text,
  ALTER COLUMN input_version SET NOT NULL,
  ADD CONSTRAINT optimizations_input_version_check CHECK (length(input_version) > 0);
