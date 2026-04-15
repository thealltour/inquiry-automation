# modules/push

## 역할

모바일 **푸시 디바이스 토큰** 등록 API를 둡니다. 문의 알림 등은 이후 워커·푸시 프로바이더와 연동합니다.

## 엔드포인트(계약 초안)

| 메서드 | 경로 | 설명 |
|--------|------|------|
| POST | `/push/devices` | `deviceToken`, `platform` 등록 |

## 상태 전이

`push_devices` 는 `is_active`, `last_seen_at` 로 수명을 관리합니다(스키마 초안 참고). 별도 문자열 status enum은 두지 않습니다.

## 구현 상태

- placeholder controller + 라우트
- TODO: repository — `push_devices` upsert

## 다른 폴더와의 관계

- `modules/inquiries`: 알림 트리거 시 토큰 조회(예정)
- `packages/types`의 `PushDevice`, `PushPlatform`
