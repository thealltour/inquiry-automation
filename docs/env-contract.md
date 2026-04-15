# Env Contract

## Common

- `NODE_ENV`
- `APP_VERSION` (optional)
- `LOG_LEVEL`

## DB (Docker Base Stack)

- `DB_NAME`
- `DB_USER`
- `DB_PASSWORD`
- `DB_PORT`

## Backend

- `BACKEND_PORT`
- `DATABASE_URL` (db-backed health up을 위해 required)

## Worker

- `WORKER_AGENT_ID` (required)
- `WORKER_PORT` (default: `4001`)
- `BACKEND_BASE_URL`
- `WORKER_POLL_INTERVAL_MS`
- `WORKER_POLLING_INTERVAL_MS`
- `WORKER_HEARTBEAT_INTERVAL_MS`
- `WORKER_STALE_THRESHOLD_MS`
- `WORKER_MAX_RETRY_COUNT`
- `WORKER_RETRY_BASE_DELAY_MS`
- `WORKER_RETRY_MAX_DELAY_MS`
- `WORKER_NAME`
- `WORKER_MYSHOP_BRIDGE_MODE`
- `WORKER_MYSHOP_MOCK_RESULT`
- `WORKER_BRIDGE_TIMEOUT_MS`
- `WORKER_TRACE_ID_ENABLED`
- `WORKER_SUPABASE_URL`
- `WORKER_SUPABASE_KEY`

## Shared

- `BACKEND_BASE_URL`
- `WORKER_BASE_URL` (legacy alias)

## Development (Compose Override)

- dev override에서는 `.env` + `.env.dev` 조합을 사용할 수 있음
- `docker-compose.dev.yml`의 `env_file`은 optional(`required: false`)로 설정되어, 파일이 없어도 기본 스택은 동작
- compose 변수 우선순위 특성상 값이 있으면 base 기본값(`${VAR:-default}`)보다 우선 적용됨
- 개발 기본값(권장):
  - `WORKER_AGENT_ID=local-dev-worker`
  - `BACKEND_PORT=3001`
  - `WORKER_PORT=4001`
  - `DB_NAME=customer_inquiry_automation`
  - `DB_USER=postgres`
  - `DB_PASSWORD=postgres`
  - `DB_PORT=5432`

## Standard vs Deprecated

### Standard

- `BACKEND_PORT`
- `DATABASE_URL`
- `BACKEND_BASE_URL`
- `WORKER_PORT`
- `WORKER_AGENT_ID`
- `WORKER_NAME`
- `WORKER_POLL_INTERVAL_MS`
- `WORKER_POLLING_INTERVAL_MS`
- `WORKER_HEARTBEAT_INTERVAL_MS`
- `WORKER_STALE_THRESHOLD_MS`
- `WORKER_MAX_RETRY_COUNT`
- `WORKER_RETRY_BASE_DELAY_MS`
- `WORKER_RETRY_MAX_DELAY_MS`
- `WORKER_MYSHOP_BRIDGE_MODE`
- `WORKER_MYSHOP_MOCK_RESULT`
- `WORKER_BRIDGE_TIMEOUT_MS`
- `WORKER_TRACE_ID_ENABLED`
- `WORKER_SUPABASE_URL`
- `WORKER_SUPABASE_KEY`
- `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`
- `APP_VERSION`, `LOG_LEVEL`, `NODE_ENV`

### Deprecated / Alias

- `WORKER_BASE_URL`
  - legacy alias, 현재는 `BACKEND_BASE_URL` 사용 권장
- `WORKER_EXECUTION_POLL_INTERVAL_MS`
  - legacy alias, 현재는 `WORKER_POLLING_INTERVAL_MS` 사용 권장

## Address Rules

### Docker internal

- api: `http://api:3001`
- worker: `http://worker:4001`
- db: `db:5432`

### Local direct run

- api: `http://localhost:3001`
- worker: `http://localhost:4001`
- db: `localhost:5432`

## Where Each Env Is Used

- `BACKEND_PORT`
  - used by: `apps/api/main.ts`
- `DATABASE_URL`
  - used by: `apps/api/src/db/pg.ts`
- `BACKEND_BASE_URL`
  - used by: `apps/worker/src/config.ts`
- `WORKER_POLL_INTERVAL_MS`
  - used by: `apps/worker/src/config.ts`
- `WORKER_POLLING_INTERVAL_MS`, `WORKER_EXECUTION_POLL_INTERVAL_MS`(legacy)
  - used by: `apps/worker/src/config/workerConfig.ts`
- `WORKER_AGENT_ID`
  - used by: `apps/worker/src/config.ts`
- `WORKER_PORT`
  - used by: `apps/worker/src/health/healthServer.ts`
- `WORKER_HEARTBEAT_INTERVAL_MS`, `WORKER_STALE_THRESHOLD_MS`, `WORKER_MAX_RETRY_COUNT`, `WORKER_RETRY_BASE_DELAY_MS`, `WORKER_RETRY_MAX_DELAY_MS`, `WORKER_NAME`
  - used by: `apps/worker/src/config/workerConfig.ts`
- `WORKER_MYSHOP_BRIDGE_MODE`, `WORKER_MYSHOP_API_BASE_URL`, `WORKER_MYSHOP_API_KEY`, `WORKER_MYSHOP_REQUEST_TIMEOUT_MS`, `WORKER_MYSHOP_EXECUTE_PATH`, `WORKER_MYSHOP_HEALTHCHECK_PATH`
  - used by: `apps/worker/src/config/workerConfig.ts`
- `APP_VERSION`, `NODE_ENV`
  - used by: `apps/api/main.ts`, `apps/worker/src/health/healthServer.ts`

## Rules

- 서비스 간 통신에서 localhost 사용 금지
- `/health` 는 Docker/infra healthcheck 기준 endpoint
- DB 연결 불가 시 unhealthy (`HTTP 500`) 처리
- Docker 환경에서는 아래 사용 예정:
  - `http://backend:3001`
  - `http://worker:4001`

## Troubleshooting Notes

- Docker 내부 통신:
  - `BACKEND_BASE_URL=http://api:3001`
  - `DATABASE_URL` host는 `db`
- 로컬 직접 실행:
  - `BACKEND_BASE_URL=http://localhost:3001`
  - `DATABASE_URL` host는 `localhost`

## Production Env / Secret Policy

- production env 파일(`.env.prod`)의 실값은 git에 커밋하지 않음
- secret은 배포 플랫폼의 secret/environment manager 또는 서버 runtime env로 주입
- 주요 secret:
  - `DATABASE_URL`
  - `WORKER_SUPABASE_KEY`
  - `WORKER_MYSHOP_API_KEY`
  - 기타 provider credential
- `APP_VERSION`, `LOG_LEVEL`, `NODE_ENV`는 runtime 주입 가능
