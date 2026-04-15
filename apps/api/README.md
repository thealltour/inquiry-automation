# apps/api

## 역할

문의·답장·에이전트·푸시 등 도메인 API와 헬스 체크를 제공하는 Node.js 서버 패키지입니다.

## 현재 단계 (PR-API-5 이후)

- **런타임**: Node `http`, `GET /health`, JSON 바디, 공통 에러 JSON (`ok: false` + `error.code` / `error.message`).
- **DB**: `pg` + `DATABASE_URL` 싱글톤 풀 (`src/db/pg.ts`).
- **실제 구현됨**:
  - agents / inquiries / reply_drafts (이전 PR과 동일)
  - `POST /inquiries/:id/send` — `reply_jobs` 생성, `target_agent_id` 선정(동일 `site_type`·`online`·`last_seen_at` 최신 1명), `inquiries.status → queued`
  - **Jobs (에이전트 실행 루프)**: `GET /jobs/:id`, `GET /jobs/pull`, `POST /jobs/:id/start`, `POST /jobs/:id/success`, `POST /jobs/:id/fail` — DB 조회·상태 반영 및 연결된 `inquiries.status` 동기화 (`queued`→`sending`→`sent`/`failed`).
- **아직 미구현**: `retry_wait`/자동 재시도, `push` 실제 발송, 인증·권한 체계, `audit_logs` 적재 등.

## 요구 사항

- PostgreSQL에 `schema.sql` 적용.
- `DATABASE_URL` 설정 (Docker 시 `infra/env/api.env.example` 참고).
- 사용할 `site_type` 은 `sites` 테이블에 존재해야 함 (`src/db/README.md`).
- send 시 해당 `site_type` 에 **온라인 에이전트**가 없으면 **409** `no_available_agent`.

## Jobs API 요약 (상태·에러)

- **`reply_jobs`**: `queued` → `executing` (`start`) → `succeeded` (`success`) 또는 `failed` (`fail`). `GET /jobs/pull` 은 **조회만** 하며 행 상태를 바꾸지 않습니다.
- **`inquiries`**: `start` 시 `sending`, `success` 시 `sent`, `fail` 시 `failed`.
- **에이전트 검증**: `target_agent_id` 와 요청 `agentId` 가 다르면 **403** `forbidden_agent`. 이미 종료된 잡에 대한 `success`/`fail` 재호출, 또는 허용되지 않는 상태 전이는 **409** `invalid_job_state`.

## 다음 단계

- 재시도 큐·`push`·인증·감사 로그 등

## 로컬 실행

```bash
pnpm dev
# 또는
pnpm build && pnpm start
```

Docker: `docker compose -f infra/docker/compose/docker-compose.yml up --build`

## 문서

- 라우트 조립: `src/app/README.md`
- DB: `src/db/README.md`
- 모듈: `src/modules/*/README.md`

## 다른 폴더와의 관계

- `apps/worker`: 잡 소비(예정)
- `packages/types`: 공유 타입
- `infra`: Compose·환경 변수
