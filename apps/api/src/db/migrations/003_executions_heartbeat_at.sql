-- PR-WORKER-14: RUNNING execution 생존 신호 (executions 테이블 존재 전제)

ALTER TABLE executions
  ADD COLUMN IF NOT EXISTS heartbeat_at timestamptz NULL;

CREATE INDEX IF NOT EXISTS executions_status_heartbeat_at_idx
  ON executions (status, heartbeat_at);
