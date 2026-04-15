# apps/extension

## 역할

웹 자동화를 수행하는 Chrome 확장 프로그램 패키지입니다. 백그라운드·콘텐츠 스크립트와 사이트별 어댑터로 구성됩니다.

## 예정 코드

Service worker, content scripts, 사이트 A/B/C 전용 DOM·네트워크 어댑터, 감지·보정·답장 흐름, 팝업·옵션 UI.

## 다른 폴더와의 관계

- `packages/types`: 문의·답장 등 공유 타입
- `apps/api`: 인증·문의 동기화 등 REST 연동
- `infra`: 로컬 API URL 등 개발 환경
