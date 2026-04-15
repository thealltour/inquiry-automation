# Bridge HTTP 계약 (worker ↔ 외부 실행기)

단일 엔드포인트, JSON 전용. extension / 로컬 stub / 클라우드 실행기 모두 이 형식을 맞추면 worker 와 연동할 수 있습니다.

## 엔드포인트

```http
POST /execute
Content-Type: application/json
```

`GET /health` — Dev Stub 전용 헬스(JSON).

## 요청: `BridgeExecuteRequest`

| 필드 | 타입 | 필수 | 설명 |
|------|------|------|------|
| `jobId` | string | 예 | `reply_jobs.id` |
| `siteType` | string | 아니오 | 사이트 키 |
| `traceId` | string | 아니오 | worker 생성 추적 ID |
| `payload` | object | 아니오 | 잡별 데이터(예: `reply_job` 필드) |
| `meta` | object | 아니오 | `agentId`, `attempt`, `requestedAt`(ISO) |

### 예시

```json
{
  "jobId": "550e8400-e29b-41d4-a716-446655440000",
  "siteType": "myshop",
  "traceId": "job_550e8400_1712345678901_a1b2c3d4",
  "payload": {
    "jobKind": "reply_job",
    "inquiryId": "...",
    "replyText": "...",
    "targetAgentId": "...",
    "jobStatus": "executing"
  },
  "meta": {
    "agentId": "...",
    "attempt": 1,
    "requestedAt": "2026-04-14T12:00:00.000Z"
  }
}
```

## 응답: `BridgeExecuteResponse`

### 비즈니스 성공 (HTTP 200)

```json
{ "ok": true, "status": "success", "message": "...", "metadata": {} }
```

### 비즈니스 실패 (HTTP 200)

```json
{ "ok": true, "status": "fail", "message": "...", "metadata": {} }
```

### 중단 (HTTP 200)

```json
{ "ok": true, "status": "aborted", "message": "...", "metadata": {} }
```

`aborted` 일 때 worker 는 **`jobs/success` / `jobs/fail` 을 호출하지 않습니다.**

### 페이로드 오류 (HTTP 200, transport 관점에서의 실패)

```json
{ "ok": false, "message": "..." }
```

worker 는 이를 **실패(`fail`)** 로 매핑합니다.

## HTTP status 와 JSON 의 관계

| HTTP | 의미 |
|------|------|
| 2xx | transport 성공 — 본문을 `BridgeExecuteResponse` 로 파싱 |
| 비 2xx | transport 실패 — worker 는 `ok: false` 와 동등하게 처리 |

## worker 측 처리 요약

| JSON `status` / `ok` | worker |
|---------------------|--------|
| `ok: true`, `success` | `markJobSuccess` |
| `ok: true`, `fail` | `markJobFail` |
| `ok: true`, `aborted` | API 완료 호출 없음 |
| `ok: false` 또는 파싱 실패 / timeout / 네트워크 | `markJobFail` (메시지 규칙은 worker README 참고) |

## 타입 정의 (소스)

`apps/worker/src/bridges/bridgeTypes.ts` 의 `BridgeExecuteRequest`, `BridgeExecuteResponse`, `BridgeStatus` 와 일치해야 합니다.
