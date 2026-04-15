# packages/types

## 역할

모노레포 전역에서 참조하는 TypeScript 타입·인터페이스만 둡니다. 런타임 의존성을 두지 않습니다.

## 예정 코드

사이트, 문의, 답장, 잡, 에이전트, API DTO 정의.

## 다른 폴더와의 관계

- 모든 `apps/*`, `packages/shared`: 여기 타입을 import
- API와 클라이언트 간 계약 단일 소스
