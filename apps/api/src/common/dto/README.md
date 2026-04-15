# common/dto

## 역할

HTTP API **요청·응답 JSON 계약**(camelCase)의 TypeScript 초안을 둡니다. DB 스키마(`schema.sql`)의 snake_case 컬럼과의 매핑은 이후 repository에서 수행합니다.

## 파일

| 파일 | 내용 |
|------|------|
| `common.dto.ts` | 페이지네이션, `OkDto`, 푸시 등록 요청/응답 |
| `agent.dto.ts` | 에이전트 등록·heartbeat |
| `inquiry.dto.ts` | 문의 감지·목록·상세 |
| `reply.dto.ts` | 답장 초안 저장·목록 |
| `job.dto.ts` | 전송 잡 생성·조회·pull·실행 보고 |

## 다른 폴더와의 관계

- `packages/types`: 엔티티·상태 유니온(`InquiryStatus` 등)과 정합
- `modules/*/*.controller.ts`: DTO를 참고해 placeholder 응답 형태 유지
