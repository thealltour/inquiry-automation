# Runtime Architecture

## Services

- API (`apps/api`)
- Worker (`apps/worker`)

## Flow

chrome extension -> API -> Worker

## Worker Behavior

- polling loop
- execution pipeline
- retry / recovery / heartbeat

## Worker Health

- endpoint: `/health`
- checks:
  - pollingLoop
  - executionLoop
  - heartbeat
  - shutdown

## Backend Health

- `/health` endpoint 제공
- checks:
  - process
  - db
- Docker healthcheck 는 해당 endpoint 사용 예정
- `/ready` 분리는 필요 시 후속 PR에서 추가

## Docker Base Stack

- services:
  - db
  - api
  - worker
- internal network:
  - api -> db
  - worker -> api
- healthcheck:
  - db: `pg_isready`
  - api: `/health`
  - worker: `/health`

## Docker Dev Override

- base compose + dev override 조합:
  - `infra/docker/compose/docker-compose.yml`
  - `infra/docker/compose/docker-compose.dev.yml`
- dev override는 repo bind mount(`../../../:/app`)를 사용
- `node_modules` 충돌 방지를 위해 api/worker용 named volume을 별도로 사용
- 현재 `api`/`worker` dev 스크립트는 watch 기반이 아니므로, 코드 수정 후 컨테이너 재시작이 필요할 수 있음
- 주요 명령:
  - `pnpm docker:dev:up`
  - `pnpm docker:dev:ps`
  - `pnpm docker:dev:logs`
  - `pnpm docker:dev:down`

## Local Operations / Run Commands

- 목적: 운영 배포 절차가 아니라 로컬 Docker 실행 표준 정리
- base compose:
  - `pnpm docker:up`
  - `pnpm docker:ps`
  - `pnpm docker:logs`
  - `pnpm docker:down`
- dev override:
  - `pnpm docker:dev:up`
  - `pnpm docker:dev:ps`
  - `pnpm docker:dev:logs`
  - `pnpm docker:dev:down`
- health 점검 순서(권장):
  1. `db` 상태 확인
  2. `api` health 확인
  3. `worker` health 확인

## Environment Profiles

### Local Direct Run

- api: `http://localhost:3001`
- worker: `http://localhost:4001`
- database: `localhost:5432`

### Docker Base Stack

- api: service name `api`
- worker: service name `worker`
- db: service name `db`

### Docker Dev Override

- bind mount 기반(`../../../:/app`)
- `.env` + `.env.dev` 조합(`env_file`, optional) 사용 가능

### Future Production

- external DB 연결 가능
- secret manager / runtime injected env 전제

## Production Topology

- local: `db + api + worker` all-in-one compose 가능
- production: external DB + `api + worker` 권장
- worker는 내부 서비스 유지 권장(외부 직접 공개 최소화)
- reverse proxy는 api 앞단에 배치
- health endpoint 사용:
  - api `/health`
  - worker `/health`

## Future (Docker)

- backend -> `http://backend:3001`
- worker -> `http://worker:4001`
