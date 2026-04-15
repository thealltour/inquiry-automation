# modules/jobs

## 역할

앱 **전송 요청**(`reply_jobs` 생성), 앱·에이전트의 **잡 조회·pull·실행 보고** API를 둡니다.

## 구현 범위 (PR-API-5)

| 메서드 | 경로 | 상태 |
|--------|------|------|
| POST | `/inquiries/:id/send` | **DB 반영** — 트랜잭션으로 잡 생성 + 문의 `queued` |
| GET | `/jobs/:id` | **DB 반영** — 단건 조회 |
| GET | `/jobs/pull` | **DB 반영** — `queued` 잡만 조회(상태 변경 없음) |
| POST | `/jobs/:id/start` | **DB 반영** — 잡 `executing` + 문의 `sending` |
| POST | `/jobs/:id/success` | **DB 반영** — 잡 `succeeded` + 문의 `sent` |
| POST | `/jobs/:id/fail` | **DB 반영** — 잡 `failed` + `error_message` + 문의 `failed` |

## `GET /jobs/pull`

- Query: `agentId` 필수(공백 불가), `siteType` 선택(형식 검증), `limit` 선택(기본 20, 상한 100).
- `target_agent_id = agentId` 이고 `status = 'queued'` 인 행만 반환합니다. 선택 시 `site_type` 도 일치합니다.
- 정렬: `queued_at ASC`, `created_at ASC`.
- **이 PR에서는 pull 이 DB 상태를 변경하지 않습니다.** 실행 시작은 `POST /jobs/:id/start` 만 담당합니다.

## `POST /jobs/:id/start`

- Body: `agentId` 필수, `startedAt` 선택(ISO-8601).
- 트랜잭션: 잡 `FOR UPDATE` → `target_agent_id` 일치 및 `status = queued` 일 때만 `executing`, `started_at` 갱신 → 연결 문의 `sending`.

## `POST /jobs/:id/success` / `fail`

- Body: `agentId` 필수, `finishedAt` 선택(ISO-8601). `success` 는 `resultPayload`(선택, JSON 객체) 검증만(현재 DB 미저장). `fail` 은 `errorMessage` 필수(길이 상한), `errorPayload`(선택) 검증만.
- 트랜잭션: 잡 `FOR UPDATE` → `status = executing` 이고 대상 에이전트 일치일 때만 종료 상태로 갱신 → 문의 `sent` 또는 `failed`.
- 이미 `succeeded`/`failed` 인 잡에 대한 재호출은 **409** `invalid_job_state` 입니다. 다른 에이전트가 호출하면 **403** `forbidden_agent` 입니다.

## `POST /inquiries/:id/send` 동작

1. 문의 `FOR UPDATE` 로 존재 확인 → 없으면 **404**.
2. `browser_agents` 에서 `target_agent_id` 선정(아래 정책) → 없으면 **409** `no_available_agent`.
3. `reply_jobs` insert (`status = queued`, `queued_at = now()`, `retry_count = 0`).
4. `inquiries.status = 'queued'`, `updated_at = now()`.

### `target_agent_id` 선정 (단순 고정 정책)

- `browser_agents.site_type` = 문의의 `site_type`
- `status = 'online'`
- `last_seen_at IS NOT NULL`
- `ORDER BY last_seen_at DESC, updated_at DESC, created_at DESC` → **1건**

라운드로빈·busy 회피·복수 분산은 **하지 않음**.

### 재전송 정책 (임시)

문의가 `sent`, `failed`, `sending` 등 **어떤 상태이든** send 를 허용합니다. 매 요청마다 새 `reply_jobs` 행이 생기고, 문의는 다시 `queued` 로 덮어씁니다. 운영 규칙은 이후 PR에서 좁힐 수 있습니다.

### 요청 바디

- `replyText`: 필수, 최대 100,000자.
- `requestedBy`: 필수, 최대 256자 — **검증만**(현재 `reply_jobs` 테이블 컬럼 없음, 감사 로그 등은 추후).

## 상태 전이 (이 PR)

| 엔티티 | 전이 |
|--------|------|
| `reply_jobs` | `queued` → `executing` → `succeeded` \| `failed` |
| `inquiries` | `queued` → `sending` → `sent` \| `failed` |

`retry_wait`/자동 재시도, `picked` 단계, `push`, 인증, `audit_logs` 적재는 **이 PR 범위 밖**입니다.

## 파일

- `jobs.routes.ts` — 라우트 순서
- `jobs.controller.ts` — send + jobs CRUD/실행 API
- `jobs.repository.ts` — send 트랜잭션 + `getJobById`, `pullQueuedJobsForAgent`, `startJobTransaction`, `markJobSucceededTransaction`, `markJobFailedTransaction`

## 다른 폴더와의 관계

- `modules/agents`: 선정 대상 `browser_agents`
- `modules/inquiries`: 문의 상태·`site_type`
- `apps/worker`: pull 소비(예정)
