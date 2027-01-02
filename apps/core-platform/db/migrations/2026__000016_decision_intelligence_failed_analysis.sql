ALTER TABLE decision_intelligence.recommendations
  DROP CONSTRAINT recommendations_analysis_status_check,
  ADD CONSTRAINT recommendations_analysis_status_check CHECK (
    analysis_status IN ('PENDING', 'COMPLETED', 'FAILED')
  );
