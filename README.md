# customer-inquiry-automation

고객 문의 자동화를 위한 모노레포입니다. **Chrome 익스텐션 1개**(프로필별 browser agent), **Backend API 1개**, **Worker 1개**, **iPhone 앱 1개**, **Docker Desktop** 로컬 스택을 전제로 합니다.

핵심 흐름: 익스텐션 문의 감지 → API 저장 → 앱 조회·답안 작성 → 전송 요청 → `reply_job` 생성 → 에이전트 job pull → 익스텐션 전송 → 성공/실패 보고.

## 구조

| 경로 | 역할 |
|------|------|
| `apps/extension` | 사이트별 어댑터·자동화(코드 계약은 별도) |
| `apps/api` | HTTP API — **계약 초안**(DTO + placeholder 라우트) + `schema.sql` |
| `apps/worker` | jobs API 검증용 시뮬레이터(`pnpm worker:sim`) + 향후 실제 워커 |
| `apps/bridge-server` | Worker HTTP → WebSocket → Chrome extension 실연결 브리지 |
| `apps/mobile` | React Native 클라이언트 |
| `packages/types` | 공유 타입·상태 유니온 |
| `packages/shared` / `packages/config` | 공유 보조 코드·설정 |
| `apps/api/src/db` | PostgreSQL DDL 초안 |
| `infra` | Docker Compose·env 예시 |

## 현재 단계 요약

1. **모노레포·pnpm workspace** 정리됨  
2. **Docker** 로 API·워커·Postgres·Redis 기동 가능(placeholder 프로세스)  
3. **DB 스키마 SQL 초안** (`apps/api/src/db/schema.sql`)  
4. **HTTP API 계약 초안** — `apps/api/src/common/dto`, `src/modules/*/(routes|controller).ts`, `src/app/routes.ts` 에 엔드포인트·DTO 정리, 실제 DB/비즈니스 로직 없음  

## 로컬 백엔드(Docker)

```bash
docker compose -f infra/docker/compose/docker-compose.yml up --build
```

또는 `pnpm docker:up` / `pnpm docker:down`.

- Local Docker 실행 절차: `docs/local-docker-runbook.md`
- env 계약 문서: `docs/env-contract.md`
- 운영 전환 경로: `docs/deployment-path.md`

- API: `http://localhost:3001/health` 및 위 표의 REST 경로(placeholder 응답)
- Postgres / Redis: compose 참고
- 스키마 적용: `psql "$DATABASE_URL" -f apps/api/src/db/schema.sql` (수동)

호스트만: `pnpm dev:api`, `pnpm dev:worker`.  
Jobs 루프 검증: `pnpm worker:sim`, myshop mock/http: `pnpm worker:myshop:mock` / `pnpm worker:myshop:http`.  
**실제 extension 연결**: `pnpm bridge:dev`(또는 `bridge:start`) → extension 로드·`agentId` 설정 → `pnpm worker:bridge`(필요 시 `--bridge-api-key` = `BRIDGE_TOKEN`).  
**HTTP stub만**(Node): `pnpm bridge:stub`(기본 포트 3010) + `pnpm worker:myshop:http -- --bridge-base-url=http://127.0.0.1:3010`.  
자세한 옵션은 `apps/worker/README.md`, `apps/bridge-server/README.md`, 계약은 `apps/worker/docs/bridge-protocol.md`.
