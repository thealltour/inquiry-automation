-- PR-WORKER-12: execution 시도별 이력 (executions 테이블이 이미 존재한다고 가정)
-- PostgreSQL 13+ gen_random_uuid() 사용 (schema.sql 과 동일)

CREATE TABLE IF NOT EXISTS execution_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  execution_id uuid NOT NULL REFERENCES executions (id) ON DELETE CASCADE,
  attempt_no integer NOT NULL,
  status text NOT NULL,
  started_at timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz NULL,
  error text NULL,
  result jsonb NULL,
  worker_name text NULL,
  trigger_reason text NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_execution_attempts_attempt_no_positive CHECK (attempt_no >= 1),
  CONSTRAINT chk_execution_attempts_status CHECK (
    status IN ('RUNNING', 'SUCCESS', 'FAILED', 'STOPPED')
  )
);

CREATE UNIQUE INDEX IF NOT EXISTS execution_attempts_execution_id_attempt_no_idx
  ON execution_attempts (execution_id, attempt_no);

CREATE INDEX IF NOT EXISTS execution_attempts_execution_id_idx
  ON execution_attempts (execution_id);

CREATE INDEX IF NOT EXISTS execution_attempts_started_at_idx
  ON execution_attempts (started_at DESC);
