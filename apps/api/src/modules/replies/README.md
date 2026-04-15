# modules/replies

## 역할

모바일 앱에서 작성하는 **답장 초안** 저장·조회 API를 둡니다. 경로는 문의 리소스 하위입니다.

## 엔드포인트

| 메서드 | 경로 | 구현 상태 |
|--------|------|-----------|
| POST | `/inquiries/:id/drafts` | **DB 반영** — `reply_drafts` insert, `site_type` 은 부모 `inquiries` 행에서 사용 |
| GET | `/inquiries/:id/drafts` | **DB 조회** — 문의 존재 시 해당 `inquiry_id` 초안 목록 |

## `inquiries.status` 갱신 (초안 저장 시)

`POST …/drafts` 성공 후, 아래일 때만 `draft_saved` 로 갱신합니다.

- 현재 `status` 가 `detected`, `notified`, `opened` 중 하나일 때

이미 `draft_saved`, `queued`, `sending`, `sent`, `failed` 이면 **상태를 덮어쓰지 않습니다** (뒤로 되돌리지 않음).

트랜잭션: 문의 행 `FOR UPDATE` → 초안 `INSERT` → 위 조건의 `UPDATE inquiries`.

## 요청 계약

- `replyText`: 필수, 공백 불가, 최대 100,000자.
- `createdBy`: 필수, 공백 불가, 최대 256자.

## 파일

- `replies.routes.ts` — 라우트
- `replies.controller.ts` — 검증·응답
- `replies.repository.ts` — SQL (`pg`, 트랜잭션)

## 다른 폴더와의 관계

- `modules/inquiries`: FK `inquiry_id`, `ReplyDraftRow` 타입 재사용
- `modules/jobs`: 전송 요청(`POST …/send`) — 미구현
