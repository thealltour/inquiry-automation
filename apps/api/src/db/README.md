# src/db

## 역할

PostgreSQL **스키마 초안**과 **런타임 연결 유틸**을 둡니다.

## 현재 단계

- **마이그레이션 도구 없음** — `schema.sql` 은 수동 적용 또는 향후 마이그레이션 기준 스냅샷입니다.
- **ORM 없음** — `pg` 드라이버 + 파라미터 바인딩 SQL만 사용합니다.
- **연결**: `pg.ts` 의 싱글톤 `Pool` 이 `DATABASE_URL` 로 접속합니다.

## 파일

| 파일 | 설명 |
|------|------|
| `schema.sql` | 핵심 테이블 DDL 초안 |
| `pg.ts` | `getPool()`, `query()` 래퍼 |

## `browser_agents` 등록 전제

`browser_agents.site_type` 은 `sites(site_type)` FK 이므로, **해당 `site_type` 행이 `sites` 에 있어야** `POST /agents/register` 가 성공합니다. 로컬에서 예시:

```sql
INSERT INTO sites (site_type, display_name)
VALUES ('site_a', 'Site A')
ON CONFLICT (site_type) DO NOTHING;
```

## 다른 폴더와의 관계

- `modules/agents/agents.repository.ts`: `browser_agents` 쿼리
- `infra/env/*.env.example`: `DATABASE_URL` 출처
