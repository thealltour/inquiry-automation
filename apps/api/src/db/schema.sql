-- customer-inquiry-automation — PostgreSQL 스키마 초안
-- ORM/마이그레이션 도구 없이 수동 적용·리뷰용 DDL입니다.
-- gen_random_uuid() 는 PostgreSQL 13+ 코어에서 제공됩니다.
-- 증분 DDL: `src/db/migrations/` (예: execution_attempts PR-WORKER-12)

BEGIN;

-- ---------------------------------------------------------------------------
-- sites: 사이트 마스터 (site_type 이 익스텐션·API·앱 공통 키)
-- ---------------------------------------------------------------------------
CREATE TABLE sites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  site_type varchar(128) NOT NULL UNIQUE,
  display_name text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- site_configs: 사이트별 캘리브레이션·설정 JSON
-- ---------------------------------------------------------------------------
CREATE TABLE site_configs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  site_type varchar(128) NOT NULL UNIQUE
    REFERENCES sites (site_type) ON UPDATE CASCADE ON DELETE CASCADE,
  config_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- browser_agents: Chrome 프로필·익스텐션 실행 주체 (agent_id 라우팅)
-- ---------------------------------------------------------------------------
CREATE TABLE browser_agents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_id varchar(256) NOT NULL UNIQUE,
  site_type varchar(128) NOT NULL
    REFERENCES sites (site_type) ON UPDATE CASCADE ON DELETE RESTRICT,
  profile_name text,
  status varchar(32) NOT NULL DEFAULT 'offline',
  last_seen_at timestamptz,
  extension_version varchar(64),
  app_version varchar(64),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_browser_agents_site_type ON browser_agents (site_type);
CREATE INDEX idx_browser_agents_status ON browser_agents (status);

-- ---------------------------------------------------------------------------
-- inquiries: 사이트별 수신 문의
-- ---------------------------------------------------------------------------
CREATE TABLE inquiries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  site_type varchar(128) NOT NULL
    REFERENCES sites (site_type) ON UPDATE CASCADE ON DELETE RESTRICT,
  external_inquiry_id varchar(512) NOT NULL,
  customer_name text,
  subject text,
  content text,
  status varchar(32) NOT NULL DEFAULT 'detected',
  received_at timestamptz,
  detected_at timestamptz,
  raw_payload jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (site_type, external_inquiry_id)
);

CREATE INDEX idx_inquiries_status ON inquiries (status);
CREATE INDEX idx_inquiries_received_at ON inquiries (received_at DESC);

-- ---------------------------------------------------------------------------
-- reply_drafts: 앱에서 편집 중인 답장 초안
-- ---------------------------------------------------------------------------
CREATE TABLE reply_drafts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  inquiry_id uuid NOT NULL
    REFERENCES inquiries (id) ON DELETE CASCADE,
  site_type varchar(128) NOT NULL
    REFERENCES sites (site_type) ON UPDATE CASCADE ON DELETE RESTRICT,
  reply_text text NOT NULL DEFAULT '',
  created_by text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_reply_drafts_inquiry_id ON reply_drafts (inquiry_id);

-- ---------------------------------------------------------------------------
-- reply_jobs: 답장 전송 큐 (agent_id 기준 라우팅)
-- ---------------------------------------------------------------------------
CREATE TABLE reply_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  inquiry_id uuid NOT NULL
    REFERENCES inquiries (id) ON DELETE CASCADE,
  site_type varchar(128) NOT NULL
    REFERENCES sites (site_type) ON UPDATE CASCADE ON DELETE RESTRICT,
  target_agent_id varchar(256) NOT NULL
    REFERENCES browser_agents (agent_id) ON UPDATE CASCADE ON DELETE RESTRICT,
  reply_text text NOT NULL,
  status varchar(32) NOT NULL DEFAULT 'queued',
  queued_at timestamptz NOT NULL DEFAULT now(),
  started_at timestamptz,
  finished_at timestamptz,
  retry_count integer NOT NULL DEFAULT 0,
  error_message text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_reply_jobs_retry_count_nonnegative CHECK (retry_count >= 0)
);

CREATE INDEX idx_reply_jobs_status ON reply_jobs (status);
CREATE INDEX idx_reply_jobs_target_agent_id ON reply_jobs (target_agent_id);
CREATE INDEX idx_reply_jobs_site_type ON reply_jobs (site_type);
CREATE INDEX idx_reply_jobs_inquiry_id ON reply_jobs (inquiry_id);

-- ---------------------------------------------------------------------------
-- audit_logs: 이벤트·성공·실패 이력
-- ---------------------------------------------------------------------------
CREATE TABLE audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type varchar(128) NOT NULL,
  site_type varchar(128)
    REFERENCES sites (site_type) ON UPDATE CASCADE ON DELETE SET NULL,
  inquiry_id uuid
    REFERENCES inquiries (id) ON DELETE SET NULL,
  agent_id varchar(256)
    REFERENCES browser_agents (agent_id) ON UPDATE CASCADE ON DELETE SET NULL,
  payload_json jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_audit_logs_created_at ON audit_logs (created_at DESC);
CREATE INDEX idx_audit_logs_site_type ON audit_logs (site_type);
CREATE INDEX idx_audit_logs_event_type ON audit_logs (event_type);

-- ---------------------------------------------------------------------------
-- push_devices: 모바일 푸시 토큰
-- ---------------------------------------------------------------------------
CREATE TABLE push_devices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  device_token varchar(512) NOT NULL UNIQUE,
  platform varchar(16) NOT NULL DEFAULT 'ios',
  is_active boolean NOT NULL DEFAULT true,
  last_seen_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_push_devices_is_active ON push_devices (is_active);

COMMIT;
