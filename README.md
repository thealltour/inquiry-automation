# customer-inquiry-automation

고객 문의 자동화를 위한 모노레포입니다. **Chrome 익스텐션 1개**(프로필별 browser agent), **Backend API 1개**, **Worker 1개**, **iPhone 앱 1개**, **Next.js 기반 PWA 웹앱 1개**, **Docker Desktop** 로컬 스택을 전제로 합니다.

핵심 흐름: 익스텐션 문의 감지 → API 저장 → 앱 조회·답안 작성 → 전송 요청 → `reply_job` 생성 → 에이전트 job pull → 익스텐션 전송 → 성공/실패 보고.

## 구조

| 경로 | 역할 |
|------|------|
| `apps/extension` | 사이트별 어댑터·자동화(코드 계약은 별도) |
| `apps/api` | HTTP API — **계약 초안**(DTO + placeholder 라우트) + `schema.sql` |
| `apps/worker` | jobs API 검증용 시뮬레이터(`pnpm worker:sim`) + 향후 실제 워커 |
| `apps/bridge-server` | Worker HTTP → WebSocket → Chrome extension 실연결 브리지 |
| `apps/mobile` | React Native 클라이언트 |
| `apps/web` | Next.js App Router 기반 내부 운영용 PWA 골격 |
| `packages/types` | 공유 타입·상태 유니온 |
| `packages/shared` / `packages/config` | 공유 보조 코드·설정 |
| `apps/api/src/db` | PostgreSQL DDL 초안 |
| `infra` | Docker Compose·env 예시 |

## 현재 단계 요약

1. **모노레포·pnpm workspace** 정리됨  
2. **Docker** 로 API·워커·Postgres·Redis 기동 가능(placeholder 프로세스)  
3. **DB 스키마 SQL 초안** (`apps/api/src/db/schema.sql`)  
4. **HTTP API 계약 초안** — `apps/api/src/common/dto`, `src/modules/*/(routes|controller).ts`, `src/app/routes.ts` 에 엔드포인트·DTO 정리, 실제 DB/비즈니스 로직 없음  
5. **`apps/web` PWA 골격 추가** — Next.js App Router + Tailwind + React Query + Zustand 기반, 현재는 shell/placeholder 화면만 포함

## 웹앱(PWA)

```bash
corepack pnpm dev:web
```

- 기본 주소: `http://localhost:3000`
- `/` 접속 시 `/inquiries`로 이동
- `/inquiries`는 첫 실제 업무 화면으로, `GET /inquiries` 결과를 목록/로딩/에러/빈 상태로 나눠 표시
- `/settings`에서 API base URL을 저장한 뒤 `/inquiries`로 돌아와 목록을 확인하는 흐름을 권장
- 목록이 보이지 않거나 API 연결이 실패하면 먼저 `/settings`에서 Health 상태를 다시 확인
- `/inquiries/[id]`에서는 문의 메타 정보, 본문, 최신 draft/job 요약을 확인할 수 있음
- 상세 화면에서 `Drafts 보기`, `Job 보기`로 다음 흐름에 진입할 수 있음
- `/inquiries/[id]/drafts`에서는 기존 초안 목록을 조회하고 새 초안을 저장할 수 있음
- 초안 저장 후 목록이 즉시 갱신되고, 상세 화면으로 돌아가면 latestDraft 반영을 확인할 수 있음
- 상세 화면에서 `전송하기`를 누르면 `POST /inquiries/:id/send` 실행 후 `/jobs/[id]`로 즉시 이동
- `/jobs/[id]`에서는 자동 갱신(3초)과 수동 새로고침으로 `queued / processing / completed / failed` 상태를 확인
- 현재 MVP 기준 핵심 운영 플로우는 `문의 상세 -> 전송 요청 -> job 상태 확인`
- Settings 사용 순서: `API Base URL 저장 -> Health 확인 -> 홈 화면 추가 -> Device 등록`
- Settings의 Device 등록은 현재 `POST /push/devices` API 연동과 테스트 token 등록까지만 포함
- service worker는 설치성과 정적 자산 캐시 확보를 위한 최소 전략만 적용하며, API 응답은 보수적으로 캐시하지 않음
- Tailscale 내부 테스트 시 Safari에서 web 앱 접속 -> `/settings` 확인 -> 홈 화면 추가 -> 문의 처리 흐름으로 검증 가능
- web 앱의 API base URL은 `localStorage`의 settings 값이 우선이고, 없으면 `NEXT_PUBLIC_DEFAULT_API_BASE_URL`을 fallback 으로 사용
- `/settings`에서 `API Base URL`을 저장하면 이후 모든 API 호출이 새 URL을 우선 사용
- `API Base URL` 변경 또는 reset 시 inquiries/detail/drafts/jobs/health 캐시를 정리해 이전 서버 응답 잔존을 줄임
- URL 입력 시 공백과 trailing slash를 정리하며, 빈 값으로 저장하면 env fallback URL로 되돌림
- Tailscale 내부 주소 예시: `http://100.xx.xx.xx:3001`
- 저장 후 같은 화면에서 `/health`를 다시 호출해 연결 상태를 바로 확인 가능
- iPhone Safari에서는 `공유 -> 홈 화면에 추가` 순서로 설치 가능
- 내부 운영용 모바일 우선 PWA를 목표로 하며, 이후 Tailscale 내부 테스트 환경에서도 같은 진입점을 사용할 수 있도록 설계

### PWA MVP 완료 범위

- `/settings`에서 API Base URL 저장, health 확인, 설치 안내, 테스트용 device 등록 가능
- `/inquiries`에서 문의 목록 조회, 새로고침, 에러/빈 상태 확인 가능
- `/inquiries/[id]`에서 문의 상세, 최신 draft, 최신 job 확인 가능
- `/inquiries/[id]/drafts`에서 초안 목록 조회 및 새 초안 저장 가능
- 상세에서 `전송하기` 실행 후 `/jobs/[id]`로 이동 가능
- `/jobs/[id]`에서 queued / processing / completed / failed 상태 polling 가능
- iPhone Safari 및 standalone 설치 기준 safe-area, 하단 네비게이션, 터치 영역을 최소 수준으로 정리함

### 내부 테스트 체크리스트

1. `/settings`에서 올바른 API Base URL 저장
2. 같은 화면에서 Health 확인 성공 여부 점검
3. `/inquiries`에서 문의 목록 로딩/새로고침 확인
4. 문의 상세 진입 후 메타/본문/최신 draft/job 확인
5. `/inquiries/[id]/drafts`에서 초안 저장 후 목록 즉시 갱신 확인
6. 상세로 돌아가 `전송하기` 실행
7. `/jobs/[id]`에서 polling이 진행 중 상태에서는 반복되고 completed/failed 에서 멈추는지 확인
8. iPhone Safari에서 홈 화면에 추가 후 standalone 상태에서 상하단 UI 잘림이 없는지 확인

### 알려진 제한사항

- push는 현재 등록 API 검증 중심이며, 실제 브라우저 push 발송/수신은 후속 범위
- offline-first 앱이 아니며 API 응답은 캐시 우선 전략을 사용하지 않음
- 인증/접근제어가 없고 내부 테스트 환경 전제를 둠
- draft 수정/삭제, job 히스토리 목록, background sync는 이번 범위에 포함하지 않음

### Tailscale 내부 테스트 포인트

- Safari에서 접근 가능한 Tailscale API 주소를 `/settings`에 저장해야 함
- base URL을 바꾼 뒤에는 health부터 다시 확인해 이전 서버 캐시 혼선을 피하는 것이 안전함
- standalone 설치 후에도 동일한 API URL이 유지되는지 `/settings`에서 다시 확인
- API가 다른 포트에서 열려 있다면 `NEXT_PUBLIC_DEFAULT_API_BASE_URL` 또는 settings 저장값이 실제 포트와 일치해야 함

### 실행 경로

```bash
corepack pnpm dev:web
corepack pnpm build:web
corepack pnpm docker:dev:up
```

- 로컬 web 개발 서버: `http://localhost:3000`
- dev compose web 서비스도 `3000` 포트를 사용
- API 기본 예시 주소: `http://localhost:3001`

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
