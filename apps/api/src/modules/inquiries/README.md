# modules/inquiries

## 역할

익스텐션 **문의 감지 보고**, 앱 **목록·상세 조회** API를 둡니다.

## 엔드포인트

| 메서드 | 경로 | 구현 상태 |
|--------|------|-----------|
| POST | `/inquiries/detect` | **DB 반영** — `sites` 검증, `(site_type, external_inquiry_id)` 중복 시 기존 행 반환 |
| GET | `/inquiries` | **DB 조회** — 필터·페이지네이션·`received_at DESC, created_at DESC` |
| GET | `/inquiries/:id` | **DB 조회** — 단건 + `reply_drafts` / `reply_jobs` 최신 1건(읽기 전용) |

> `GET/POST /inquiries/:id/drafts` 는 `modules/replies` 라우트.

## 중복(dedup) 기준

DB `UNIQUE (site_type, external_inquiry_id)` 와 동일. 동일 키로 `detect` 재호출 시 **insert 생략**, `deduplicated: true`, HTTP **200**.

## 상태 전이 (`inquiries.status`) — 운영 계약

`detect` 신규 시 기본값 `detected`. 이후 전이는 다른 모듈·배치에서 담당 예정.

## 파일

- `inquiries.routes.ts` — 라우트
- `inquiries.controller.ts` — 검증·응답 매핑
- `inquiries.repository.ts` — SQL (`pg`)

## 다른 폴더와의 관계

- `modules/agents`: `siteTypeExists` 재사용
- `modules/replies`, `modules/jobs`: 초안·잡 **쓰기**는 다음 PR
- `packages/types`: `InquiryStatus` 등
