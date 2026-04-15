# apps

## 역할

실행 가능한 애플리케이션(확장, API, 워커, 모바일) 패키지 루트입니다.

## 예정 코드

각 하위 폴더가 독립 `package.json`을 가집니다.

## 다른 폴더와의 관계

- `packages/*`: 공유 라이브러리
- `pnpm-workspace.yaml`에 `apps/*`로 등록
