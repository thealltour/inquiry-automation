# modules/agents

## 역할

Chrome 프로필·익스텐션 **browser agent** 등록·생존 보고 API를 둡니다.

## 엔드포인트

| 메서드 | 경로 | 구현 상태 |
|--------|------|-----------|
| POST | `/agents/register` | **DB 반영** (`browser_agents` upsert, `sites` 존재 검증) |
| POST | `/agents/heartbeat` | **DB 반영** (`status`, `last_seen_at`, `updated_at`) |

## 상태 전이 (`browser_agents.status`) — 운영 계약

`online` | `offline` | `busy` | `error` — heartbeat 로 갱신, register 시 기본 `online`.

## 파일

- `agents.routes.ts` — 라우트 등록
- `agents.controller.ts` — 검증 + 응답, repository 호출
- `agents.repository.ts` — `pg` 쿼리 (upsert / heartbeat / `siteTypeExists`)

## 다른 폴더와의 관계

- `src/db/pg.ts`: 연결 풀
- `src/common/errors.ts`, `validators.ts`: 공통 처리
- `packages/types`: `AgentStatus` 등
