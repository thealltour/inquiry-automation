# packages/config

## 역할

환경·폴링·런타임 설정의 기본값과 읽기 헬퍼(순수)를 둡니다.

## 예정 코드

스키마, 기본 간격, feature flag 키 목록.

## 다른 폴더와의 관계

- `apps/extension/options`, `apps/api/src/config`: 실제 로드 지점
- 루트 `.env.example`, `infra/env`: 값의 원천
