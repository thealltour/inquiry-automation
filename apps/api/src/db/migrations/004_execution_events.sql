-- PR-WORKER-17: execution 단위 운영 이벤트 이력 (append-only)

CREATE TABLE IF NOT EXISTS execution_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  execution_id uuid NOT NULL REFERENCES executions (id) ON DELETE CASCADE,
  attempt_id uuid NULL REFERENCES execution_attempts (id) ON DELETE SET NULL,
  event_type text NOT NULL,
  event_status text NULL,
  message text NULL,
  error_code text NULL,
  metadata jsonb NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS execution_events_execution_id_idx
  ON execution_events (execution_id);

CREATE INDEX IF NOT EXISTS execution_events_attempt_id_idx
  ON execution_events (attempt_id);

CREATE INDEX IF NOT EXISTS execution_events_event_type_idx
  ON execution_events (event_type);

CREATE INDEX IF NOT EXISTS execution_events_created_at_idx
  ON execution_events (created_at DESC);
