# Local Docker Runbook

## 1. 목적

- 로컬 Docker Desktop에서 `db + api + worker`를 함께 실행하는 표준 절차
- base compose와 dev override의 차이를 구분해 재현 가능한 실행 흐름 제공

## 2. 사전 준비

- Docker Desktop 설치 및 실행 확인
- 저장소 루트에서 env 파일 준비

```bash
cp .env.example .env
cp .env.dev.example .env.dev
```

Windows PowerShell:

```powershell
Copy-Item .env.example .env
Copy-Item .env.dev.example .env.dev
```

## 3. Base Compose 실행

```bash
docker compose -f infra/docker/compose/docker-compose.yml up --build
```

- `db + api + worker` 기본 스택 기동
- bind mount 없음
- 기준 동작 확인(표준 baseline) 용도

## 4. Dev Override 실행

```bash
docker compose -f infra/docker/compose/docker-compose.yml -f infra/docker/compose/docker-compose.dev.yml up --build
```

- 개발 편의용 override 포함
- bind mount 기반
- `.env` + `.env.dev` 조합 사용 가능

## 5. 상태 확인

base:

```bash
docker compose -f infra/docker/compose/docker-compose.yml ps
```

dev:

```bash
docker compose -f infra/docker/compose/docker-compose.yml -f infra/docker/compose/docker-compose.dev.yml ps
```

## 6. 로그 확인

base:

```bash
docker compose -f infra/docker/compose/docker-compose.yml logs -f
```

dev:

```bash
docker compose -f infra/docker/compose/docker-compose.yml -f infra/docker/compose/docker-compose.dev.yml logs -f
```

서비스별 예시:

```bash
docker compose -f infra/docker/compose/docker-compose.yml logs -f api
docker compose -f infra/docker/compose/docker-compose.yml logs -f worker
docker compose -f infra/docker/compose/docker-compose.yml logs -f db
```

## 7. Health 확인

- api:
  - `curl http://localhost:3001/health`
- worker:
  - `curl http://localhost:4001/health`

## 8. 중지 / 정리

base:

```bash
docker compose -f infra/docker/compose/docker-compose.yml down
```

dev:

```bash
docker compose -f infra/docker/compose/docker-compose.yml -f infra/docker/compose/docker-compose.dev.yml down
```

볼륨까지 제거:

```bash
docker compose -f infra/docker/compose/docker-compose.yml down -v
```

## 9. 서비스별 확인 절차

1) **db 확인**
- `docker compose ... ps`에서 db health 상태 확인

2) **api 확인**
- `curl http://localhost:3001/health`
- 실패 시 db 상태와 api 로그를 먼저 확인

3) **worker 확인**
- `curl http://localhost:4001/health`
- 실패 시 worker 로그와 api 상태를 함께 확인

4) **logs 확인 우선순위**
- api health 실패: `db + api`
- worker health 실패: `worker + api`

## 10. 자주 발생하는 문제와 해결

1) **api health가 500**
- `DATABASE_URL` 확인
- db 컨테이너 health 확인
- Docker 내부 DB host는 `db`
- 로컬 직접 실행 host는 `localhost`

2) **worker health 실패**
- `WORKER_AGENT_ID` 확인
- `BACKEND_BASE_URL` 확인
- Docker 내부: `http://api:3001`
- 로컬 직접 실행: `http://localhost:3001`

3) **포트 충돌**
- `3001`, `4001`, `5432` 점유 확인
- 필요 시 `.env`에서 `BACKEND_PORT`, `WORKER_PORT`, `DB_PORT` 조정

4) **bind mount 후 변경 반영이 기대와 다름**
- 현재 dev 스크립트는 완전한 hot reload를 보장하지 않음
- 컨테이너 재시작 또는 rebuild 필요 가능

5) **node_modules 관련 문제**
- bind mount로 컨테이너 내부 설치물이 가려지지 않았는지 확인
- dev override의 named volume(`*_node_modules`) 적용 상태 확인

## 11. Known Limitations

- dev override는 bind mount 기반이지만 완전한 hot reload를 보장하지 않을 수 있음
- 코드 변경 후 컨테이너 재시작/재빌드가 필요할 수 있음
- DB migration/init 자동화는 이 runbook 범위 밖
- worker bridge/provider 실환경 연결은 별도 env 세팅 필요
- Supabase execution pipeline은 관련 env 미설정 시 비활성일 수 있음

## 12. 권장 운영 방식(로컬 기준)

- 일상 개발은 dev override 사용
- 기준 동작 확인은 base compose 사용
- compose 변경 후 health 먼저 확인
- 문제 발생 시 `logs -> ps -> health -> env` 순서로 점검
