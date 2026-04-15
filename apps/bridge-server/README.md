# apps/bridge-server

Worker `MyshopHttpBridgeClient` 가 호출하는 **실제 Bridge 서버**입니다. WebSocket 으로 Chrome extension 과 연결하고, `POST /execute` 를 `requestId` 상관으로 처리합니다.

## 실행

```bash
pnpm bridge:dev
# 또는
pnpm bridge:start
```

## 환경 변수

| 변수 | 기본 | 설명 |
|------|------|------|
| `BRIDGE_SERVER_PORT` / `PORT` | `3020` | HTTP + WS 업그레이드 동일 포트 |
| `BRIDGE_TOKEN` | 없음 | 설정 시 `Authorization: Bearer` 및 extension `register.token` 필수 |
| `BRIDGE_EXECUTE_TIMEOUT_MS` | `30000` | extension 응답 대기 |

## 엔드포인트

- `GET /health` — `{ "ok": true }`
- `GET /sessions` — Bearer 필요(토큰 설정 시), `{ ok, sessions: [{ agentId, connectedAt }] }`
- `POST /execute` — worker 계약(JSON), Bearer 필요(토큰 설정 시)
- WebSocket `ws://host:3020/ws` — extension 연결

## Extension

1. `pnpm --filter @customer-inquiry-automation/extension build`
2. Chrome → 확장 프로그램 → 압축해제된 확장 프로그램 로드 → `apps/extension` (manifest 기준 `dist/` 존재)
3. `chrome.storage.local.set({ agentId: '<worker와 동일 UUID>', bridgeToken: '<BRIDGE_TOKEN과 동일>' })` (토큰 사용 시)

전체 흐름은 루트 `README.md` 및 `apps/worker/docs/bridge-protocol.md` 참고.
