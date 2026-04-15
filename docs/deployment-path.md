# Deployment Path

## 1. Current Baseline

- local docker compose 기반 실행 가능
- services: `api`, `worker`, `db`
- health endpoint 준비됨:
  - api: `/health`
  - worker: `/health`

## 2. First Production Path (Single Server)

- 단일 Linux 서버/VM(예: EC2, VPS)에서 Docker Engine + docker compose 사용
- 운영 DB는 컨테이너 내 local db보다 external managed Postgres 권장
- reverse proxy(Nginx/Caddy) 앞단 배치 가능
- SSL/TLS 종료는 reverse proxy 또는 cloud load balancer에서 처리

## 3. Production Compose Usage

```bash
docker compose -f infra/docker/compose/docker-compose.yml -f infra/docker/compose/docker-compose.prod.yml up -d --build
```

- 기본 경로는 외부 DB 사용(`DATABASE_URL` 주입 필수)
- local db가 필요하면 profile 사용:

```bash
docker compose -f infra/docker/compose/docker-compose.yml -f infra/docker/compose/docker-compose.prod.yml --profile local-db up -d --build
```

## 4. Environment Injection

필수/핵심 런타임 env:

- `DATABASE_URL`
- `WORKER_AGENT_ID`
- `BACKEND_BASE_URL`
- `WORKER_SUPABASE_URL`, `WORKER_SUPABASE_KEY`
- provider credential (예: `WORKER_MYSHOP_API_KEY`)
- `APP_VERSION`
- `LOG_LEVEL`

원칙:

- production env는 git에 커밋하지 않음
- `.env.prod` 실파일 커밋 금지
- secret은 배포 플랫폼 secret manager 또는 서버 runtime env로 주입

## 5. Reverse Proxy / SSL

- 외부 공개 엔드포인트는 api 중심
- worker는 내부 서비스 유지 권장
- 필요 시 worker 포트 외부 publish 제거 가능
- SSL/TLS는 reverse proxy 또는 cloud LB에서 처리

## 6. Logs / Monitoring

- 최소: `docker compose logs`
- 권장: 중앙 로그 수집 전 단계라도 호스트 로그 보관 정책 필요
- health endpoint 기반 기본 모니터링 가능

## 7. Scaling Path

- api scale-out 가능
- worker scale-out 가능
- 단, 작업 중복 방지/상태 관리 전략 보강 필요
- 외부 queue/Redis/message broker는 future path

## 8. Known Limitations (Current State)

1. compose 단일 서버 운영은 가능하지만 HA 아님
2. queue/broker/distributed lock 없음
3. worker scale-out 시 작업 중복 처리 정책 추가 필요
4. DB migration/init 자동화 파이프라인 별도 필요
5. centralized logs/metrics/tracing 부재
6. secret rotation/vault 연동 부재

## 9. Future Path

- ECS / Kubernetes / Nomad / Railway / Render 등으로 전환 가능
- secret manager 연동
- autoscaling
- centralized logs
- metrics / tracing
- queue 기반 execution 구조 고도화
