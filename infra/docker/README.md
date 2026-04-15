# infra/docker

## 역할

로컬 개발용 Docker 관련 파일을 묶습니다.

## compose

`compose/docker-compose.yml` 에 **`api`**, **`worker`**, **`db`**(Postgres 16), **`redis`**(Redis 7) 서비스가 정의되어 있습니다. API는 `3001`, DB는 `5432`, Redis는 `6379` 로 호스트에 노출됩니다.

- 빌드 컨텍스트는 **모노레포 루트**이며, `apps/api/Dockerfile` · `apps/worker/Dockerfile` 로 각 이미지를 빌드합니다.
- API·워커는 **placeholder 프로세스**만 실행합니다(실제 API·큐 로직 없음).
- 환경 변수는 `infra/env/*.env.example` 을 `env_file` 로 연결합니다.

## 실행 방법

저장소 루트에서:

```bash
docker compose -f infra/docker/compose/docker-compose.yml up --build
```

## 다른 폴더와의 관계

- `infra/env`: compose `env_file` 경로
- `apps/api`, `apps/worker`: 이미지 빌드 대상
