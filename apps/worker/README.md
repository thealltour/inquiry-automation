# apps/worker

## 역할

백그라운드 잡 처리 프로세스를 둘 위치입니다. **PR-WORKER-1**부터는 extension 없이도 백엔드 `jobs` API 흐름을 검증할 수 있는 **시뮬레이터**가 포함되어 있습니다.

- 주기적으로 `GET /jobs/pull` 호출
- 잡이 있으면 `POST /jobs/:id/start` → **executor**(`execute`) → `POST /jobs/:id/success` 또는 `fail`
- 실운영 워커·브라우저 자동화는 이후 PR에서 이어갈 수 있도록 **단순한 순차 루프**로 구현

## Executor · bridge 구조 (PR-WORKER-5)

처리 흐름:

```txt
poll → start → resolve siteType → traceId → createExecutionContext(meta, bridges) → createExecutor → execute(job, context) → success | fail | (aborted 시 API 미호출)
```

```txt
worker → MyshopExecutor → ExecutionBridge → 외부 실행기(HTTP `POST /execute` / Dev Stub / 추후 extension)
```

- **오케스트레이션**: `processJob` — bridge 구현을 알지 않음. `context.meta`(예: `agentId`, `attempt`)를 bridge 요청 `meta` 로 전달.
- **실행 계약**: `JobExecutor.execute(job, context)` → `JobExecutorResult`.
- **HTTP 계약**: 요청/응답 타입은 `BridgeExecuteRequest` / `BridgeExecuteResponse` (`bridgeTypes.ts`). **전문 명세**: [`docs/bridge-protocol.md`](docs/bridge-protocol.md).

### Bridge API 요약

| 항목 | 규칙 |
|------|------|
| 엔드포인트 | **`POST /execute`** 만 (JSON, `Content-Type: application/json`) |
| HTTP status | transport 성공/실패 |
| JSON `status` | 비즈니스: **`success` \| `fail` \| `aborted`** (`BridgeStatus`) |
| `aborted` | worker 는 **`markJobSuccess` / `markJobFail` 호출 안 함** |
| timeout / 비 2xx / JSON 파싱 실패 | **`fail`** (`Myshop bridge request timed out` 등 메시지) |
| `abort` signal + `shouldStop` | **`aborted`** |

### siteType 선택 (executor 분기)

`resolveSiteTypeForExecutor(job, config)`:

```txt
trim(job.siteType) 우선, 비어 있으면 trim(config.siteType)
```

### 실패 메시지 fallback

executor가 `success: false` 인데 `message` 가 없으면 `processJob` 이 `jobs/fail` 에 **`Worker execution failed without message`** 를 사용합니다.

### traceId

`WORKER_TRACE_ID_ENABLED` 가 true(기본)이면 잡마다 `createTraceId(jobId)` 로 생성해 bridge 요청·로그에 실립니다.

### myshop bridge 모드

| 모드 | 설명 |
|------|------|
| `mock` (기본) | `MockMyshopBridge` — `WORKER_MYSHOP_MOCK_RESULT` |
| `http` | `MyshopHttpBridgeClient` — `POST {WORKER_BRIDGE_BASE_URL}/execute` |

### Bridge Dev Stub (로컬, Node HTTP만)

`src/dev-bridge/server.ts` — Node 내장 `http` 만 사용. **익스텐션 없이** HTTP 계약만 빠르게 검증할 때 씁니다.

```bash
# 터미널 1 (루트)
pnpm bridge:stub

# 터미널 2 — stub 은 기본 3010 이므로 URL 명시
pnpm worker:myshop:http -- --bridge-base-url=http://127.0.0.1:3010 --agent-id=<UUID> --site-type=myshop
```

### 실제 Bridge 서버 + Extension (`apps/bridge-server`)

WebSocket 으로 extension 과 연결하는 서버입니다. 루트에서 `pnpm bridge:dev`(기본 **3020**). Worker 는 `pnpm worker:bridge` 또는 `pnpm worker:myshop:dev`(3020 주입) + 동일 `agentId` + 선택 시 `WORKER_BRIDGE_API_KEY` = 서버 `BRIDGE_TOKEN`.

Stub 환경 변수:

| 변수 | 기본 | 설명 |
|------|------|------|
| `BRIDGE_PORT` | `3010` | listen 포트 |
| `BRIDGE_MODE` | `success` | `success` \| `fail` \| `aborted` \| `random` |
| `BRIDGE_DELAY_MS` | `0` | 응답 전 지연(ms) — worker 타임아웃보다 크게 두면 **timeout `fail`** 재현 |
| `BRIDGE_SUCCESS_RATE` | `0.8` | `BRIDGE_MODE=random` 일 때 success 비율 |

쿼리 오버라이드: `POST /execute?mode=fail` 등 (`mode` 가 있으면 해당 요청만 우선).

로그: `[BRIDGE] request jobId=... traceId=...`, `[BRIDGE] response status=...`.

### 한계

실 extension / 브라우저 자동화는 **이 계약을 구현한 별도 프로세스**로 붙이면 됩니다. worker 쪽 `ExecutionBridge` 구현체만 교체·확장하면 됩니다.

## 실행 방법

### 루트에서 한 번에 (빌드 + 실행)

```bash
pnpm worker:sim -- --agent-id=<에이전트_UUID>
# myshop + mock (루트 편의 스크립트 — agent-id 는 뒤에 추가)
pnpm worker:myshop:mock -- --agent-id=<UUID> --site-type=myshop
# Stub(3010): 다른 터미널에서 먼저 `pnpm bridge:stub` 실행 후
pnpm worker:myshop:http -- --agent-id=<UUID> --site-type=myshop --bridge-base-url=http://127.0.0.1:3010
# 실제 bridge(3020) + extension: `pnpm bridge:dev` 후
pnpm worker:myshop:dev -- --agent-id=<UUID> --site-type=myshop
```

`pnpm` 이 `apps/worker` 패키지의 `sim` 스크립트(`tsc && node dist/main.js`)를 호출합니다. 인자는 `--` 뒤에 붙입니다.

### worker 패키지 디렉터리에서

```bash
cd apps/worker
pnpm sim -- --agent-id=<에이전트_UUID> --base-url=http://127.0.0.1:3001
```

이미 빌드된 경우:

```bash
pnpm build && pnpm start -- --agent-id=<에이전트_UUID>
```

## 필수 / 선택 설정

| 항목 | 환경변수 | CLI 예시 | 기본값 | 설명 |
|------|-----------|----------|--------|------|
| 에이전트 ID | `WORKER_AGENT_ID` | `--agent-id=` | 없음 (**필수**) | `jobs/pull`·`start`·`success`/`fail` 의 `agentId` |
| 사이트 타입 | `WORKER_SITE_TYPE` | `--site-type=` | 생략 | 있으면 pull 쿼리에만 포함(백엔드 필터와 동일) |
| API 베이스 URL | `WORKER_BASE_URL` | `--base-url=` | `http://127.0.0.1:3001` | 끝 `/` 없이 |
| 폴링 주기(ms) | `WORKER_POLL_INTERVAL_MS` | `--poll-interval-ms=` | `5000` |
| 결과 모드 | `WORKER_RESULT_MODE` | `--result-mode=` | `random` | `success` \| `fail` \| `random` |
| 성공 확률 | `WORKER_SUCCESS_RATE` | `--success-rate=` | `0.8` | `resultMode=random` 일 때만 사용(0~1) |
| 고정 지연(ms) | `WORKER_PROCESSING_DELAY_MS` | `--processing-delay-ms=` | `3000` | `start` 후 **mock executor** 지연 |
| 지연 범위 | `WORKER_PROCESSING_DELAY_MIN_MS` / `MAX` | `--delay-min-ms=` / `--delay-max-ms=` | — | 둘 다 유효하면 **랜덤 지연**이 우선 |
| pull 건수 | `WORKER_PULL_LIMIT` | `--pull-limit=` | `10` | 한 번 pull 에서 가져올 최대 건수 |
| myshop bridge | `WORKER_MYSHOP_BRIDGE_MODE` | `--myshop-bridge-mode=` | `mock` | `mock` \| `http` |
| mock 결과 | `WORKER_MYSHOP_MOCK_RESULT` | `--myshop-mock-result=` | `success` | `success` \| `fail` \| `aborted` |
| bridge URL | `WORKER_BRIDGE_BASE_URL` | `--bridge-base-url=` | 없음 | `http` 모드 시 필수 권장 |
| bridge 타임아웃 | `WORKER_BRIDGE_TIMEOUT_MS` | `--bridge-timeout-ms=` | `15000` | ms |
| bridge API 키 | `WORKER_BRIDGE_API_KEY` | `--bridge-api-key=` | 없음 | 선택, `Authorization: Bearer` |
| traceId | `WORKER_TRACE_ID_ENABLED` | `--trace-id-enabled=` | `true` | `true`/`false` |

CLI 인자가 환경변수보다 우선합니다.

## 수동 검증 시나리오

1. **Postgres + API** 기동 (예: Docker compose 또는 `pnpm dev:api`).
2. **에이전트 등록·heartbeat** 로 `browser_agents` 에 대상 `agent_id` 가 `online` 이고 `site_type` 이 문의와 맞게 존재하는지 확인.
3. **문의 전송** `POST /inquiries/:id/send` 로 `reply_jobs` 가 `queued` 로 쌓이고, 해당 에이전트가 `target_agent_id` 로 잡히게 준비.
4. 시뮬레이터 실행:

   ```bash
   pnpm worker:sim -- --agent-id=<위 에이전트 UUID> --result-mode=success --processing-delay-ms=2000
   ```

5. 콘솔에서 `[WORKER][PULL]` → `[WORKER][START]` → `[WORKER][EXEC]`(필요 시 bridge 로그) → `[WORKER][DONE]` 또는 `[WORKER][FAIL]` 순서 확인.
6. DB 또는 `GET /jobs/:id` 로 `reply_jobs.status` 가 `succeeded` / 문의 `sent` 등으로 바뀌었는지 확인.

### job 없음

- 큐에 `queued` 잡이 없으면 `[WORKER][PULL] no jobs` 후 폴링 간격만큼 대기합니다.

### 실패 시뮬레이션

```bash
pnpm worker:sim -- --agent-id=<UUID> --result-mode=fail --processing-delay-ms=500
```

또는 `--result-mode=random --success-rate=0` 으로 항상 `fail` 에 가깝게 할 수 있습니다.  
실패 시 API 메시지 예: `Simulated worker failure`, `Randomized test failure`.

## 로그 예시

```
[WORKER] simulator worker starting { baseUrl: 'http://127.0.0.1:3001', ... }
[WORKER] polling loop started
[WORKER][PULL] GET /jobs/pull agentId=... limit=10
[WORKER][PULL] received 1 job(s)
[WORKER] job received id=... inquiryId=... siteType=...
[WORKER][START] POST /jobs/.../start
[WORKER][START] start ok jobId=...
[WORKER][EXEC] jobId=... siteType=demo executor=MockSiteExecutor traceId=job_... start
[WORKER][EXEC] jobId=... siteType=demo executor=MockSiteExecutor delay 3000ms
[WORKER][EXEC] jobId=... siteType=demo executor=MockSiteExecutor traceId=job_... result success
[WORKER][DONE] POST /jobs/.../success
[WORKER][DONE] success ok jobId=...
[WORKER] next poll in 5000ms
```

`Ctrl+C` 시:

```
[WORKER] shutdown requested (SIGINT), finishing current step…
[WORKER] polling loop stopped
[WORKER] exiting
```

### 성공 / 실패 / aborted / bridge 추가 예시

**myshop + mock + success:**

```text
[WORKER][EXEC] jobId=... siteType=myshop executor=MyshopExecutor traceId=job_... start
[WORKER][EXEC] jobId=... siteType=myshop executor=MyshopExecutor bridge request start traceId=job_...
[WORKER][EXEC] jobId=... siteType=myshop executor=MyshopExecutor bridge response success traceId=job_...
[WORKER][EXEC] jobId=... siteType=myshop executor=MyshopExecutor traceId=job_... result success
[WORKER][DONE] success ok jobId=...
```

**myshop + mock + fail:**

```text
[WORKER][EXEC] ... bridge response fail traceId=... message=Mock bridge simulated failure
[WORKER][FAIL] POST /jobs/.../fail message="Mock bridge simulated failure"
```

**bridge 미설정(인스턴스 없음 — 현재는 시작 시 항상 주입되므로, 코드상 `bridge missing` 분기):**

```text
[WORKER][EXEC] ... bridge missing traceId=...
[WORKER][FAIL] POST /jobs/.../fail message="Myshop bridge is not configured"
```

**aborted (success/fail API 없음):**

```text
[WORKER][EXEC] ... bridge response aborted traceId=...
[WORKER][EXEC][ABORT] jobId=... siteType=myshop executor=MyshopExecutor traceId=... aborted
```

**HTTP timeout (`fail`):**

```text
[WORKER][EXEC] ... bridge timeout traceId=...
[WORKER][FAIL] jobId=... bridge error message=Myshop bridge request timed out
[WORKER][FAIL] POST /jobs/.../fail message="Myshop bridge request timed out"
```

**실패(명시 message, mock site executor):**

```text
[WORKER][EXEC] jobId=... siteType=demo executor=MockSiteExecutor result fail message=Simulated worker failure
[WORKER][FAIL] POST /jobs/.../fail message="Simulated worker failure"
```

**실패(fallback message):**

```text
[WORKER][EXEC] jobId=... siteType=demo executor=MockSiteExecutor traceId=... result fail
[WORKER][FAIL] POST /jobs/.../fail message="Worker execution failed without message"
```

## 구현 파일 요약

| 파일 | 역할 |
|------|------|
| `src/main.ts` | 엔트리, 설정 로드, SIGINT/SIGTERM, 루프 시작 |
| `src/config.ts` | env + CLI 파싱, 기본값 |
| `src/logger.ts` | `[WORKER]…` 접두 로그 (`[WORKER][EXEC]` 포함) |
| `src/sleep.ts` | `sleep`, 폴링/지연 중단용 `interruptibleSleep` |
| `src/types.ts` | `Job` / `ReplyJobItem`·설정 타입 |
| `src/api/httpClient.ts` | `fetch` + JSON + `ApiHttpError` |
| `src/api/jobsApi.ts` | pull / start / success / fail |
| `docs/bridge-protocol.md` | HTTP bridge 계약 전문 |
| `src/dev-bridge/server.ts` | 로컬 Bridge Dev Stub (`pnpm bridge:stub`) |
| `src/bridges/bridgeTypes.ts` | `BridgeExecuteRequest` / `BridgeExecuteResponse` / `BridgeExecuteResult` |
| `src/bridges/baseExecutionBridge.ts` | `ExecutionBridge` 인터페이스 |
| `src/bridges/mockMyshopBridge.ts` | myshop mock bridge |
| `src/bridges/myshopBridgeClient.ts` | myshop HTTP `POST .../execute` + timeout |
| `src/bridges/createBridges.ts` | 설정 기반 bridge 인스턴스 생성·재사용 |
| `src/utils/createTraceId.ts` | 잡 단위 traceId 생성 |
| `src/executors/baseExecutor.ts` | `JobExecutor` / `JobExecutorResult` (`execute(job, context)`) |
| `src/executors/executionContext.ts` | `config` / `meta` / `traceId` / `bridges` / logger |
| `src/executors/executorFactory.ts` | `resolveSiteTypeForExecutor` + `createExecutor` |
| `src/executors/site/baseSiteExecutor.ts` | site executor 계층 설명·타입 재수출 |
| `src/executors/site/mockSiteExecutor.ts` | 시뮬레이션 지연 + `decideJobResult` |
| `src/executors/site/myshopExecutor.ts` | myshop → `ExecutionBridge` 호출 및 결과 변환 |
| `src/executors/site/index.ts` | site executor 배럴 |
| `src/worker/runPollingLoop.ts` | 무한 폴링(종료 플래그까지) |
| `src/worker/processJob.ts` | start → context → executor → success/fail 또는 abort |
| `src/worker/decideJobResult.ts` | mock executor 가 사용하는 모드·확률 |

## 다른 폴더와의 관계

- `apps/api` `modules/jobs`: 실제 `jobs/pull|start|success|fail` 구현체
- `infra/env/worker.env.example`: 시뮬레이터용 env 힌트
- 이후 PR: **extension RPC / native messaging** 은 `MyshopHttpBridgeClient` 대신 동일 `ExecutionBridge` 구현체를 `createBridgesFromConfig` 에 등록하거나, `ExecutionContext.bridges` 주입만 교체. `processJob` 과 jobs API 계약은 유지.
