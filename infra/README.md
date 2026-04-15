# infra

## 역할

Docker Desktop 기반 로컬 스택과 서비스별 환경 예시를 둡니다.

## 예정 코드

Compose 파일, env 템플릿, 인프라 전용 스크립트·문서.

## 다른 폴더와의 관계

- `apps/api`, `apps/worker`: Dockerfile로 이미지 빌드 후 compose에서 참조
- `infra/docker`, `infra/scripts`, `infra/docs`: 로컬 스택·자동화·인프라 문서
