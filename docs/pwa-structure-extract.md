# PWA 구축용 구조 발췌본

이 문서는 `customer-inquiry-automation` 저장소를 기준으로, PWA 웹앱 도입 여부를 판단하고 Cursor용 PR 요청문을 구체화하기 위한 발췌본입니다.

## 1. 루트 기준 전체 폴더 구조

```text
customer-inquiry-automation/
├─ apps/
│  ├─ api/
│  ├─ bridge-server/
│  ├─ extension/
│  ├─ mobile/
│  └─ worker/
├─ docs/
├─ infra/
│  ├─ docker/
│  │  └─ compose/
│  │     ├─ docker-compose.yml
│  │     ├─ docker-compose.dev.yml
│  │     └─ docker-compose.prod.yml
│  ├─ env/
│  │  ├─ api.env.example
│  │  ├─ db.env.example
│  │  └─ worker.env.example
│  └─ scripts/
├─ ios-app/
├─ packages/
│  ├─ config/
│  ├─ shared/
│  └─ types/
├─ .dockerignore
├─ .env.dev.example
├─ .env.example
├─ .gitignore
├─ package.json
├─ pnpm-lock.yaml
├─ pnpm-workspace.yaml
└─ README.md
```

메모:
- `turbo.json` 없음
- `yarn.lock`, `package-lock.json` 없음
- `apps/web`, `apps/frontend`, `next.config.*` 없음
- 현재 저장소는 `pnpm workspace + apps/packages + 별도 Swift iOS 앱(ios-app)` 구조입니다.

## 2. apps / packages 하위 구조

### 2.1 `apps/`

```text
apps/
├─ api/
│  ├─ Dockerfile
│  ├─ main.ts
│  ├─ package.json
│  ├─ tsconfig.json
│  └─ src/
│     ├─ app/
│     ├─ common/
│     ├─ config/
│     ├─ db/
│     ├─ integrations/
│     └─ modules/
├─ bridge-server/
│  ├─ package.json
│  ├─ tsconfig.json
│  └─ src/
│     ├─ routes/
│     └─ ws/
├─ extension/
│  ├─ fixtures/
│  ├─ public/
│  ├─ src/
│  │  ├─ background/
│  │  ├─ content/
│  │  ├─ options/
│  │  └─ popup/
│  ├─ manifest.json
│  ├─ package.json
│  └─ tsconfig.json
├─ mobile/
│  ├─ android/
│  ├─ ios/
│  ├─ src/
│  │  ├─ api/
│  │  ├─ components/
│  │  ├─ constants/
│  │  ├─ hooks/
│  │  ├─ navigation/
│  │  ├─ push/
│  │  ├─ screens/
│  │  ├─ services/
│  │  ├─ store/
│  │  └─ utils/
│  ├─ package.json
│  └─ tsconfig.json
└─ worker/
   ├─ Dockerfile
   ├─ package.json
   ├─ tsconfig.json
   └─ src/
      ├─ api/
      ├─ bridges/
      ├─ config/
      ├─ dev-bridge/
      ├─ executors/
      ├─ health/
      ├─ jobs/
      ├─ processors/
      ├─ queues/
      ├─ services/
      ├─ types/
      ├─ utils/
      └─ worker/
```

### 2.2 `packages/`

```text
packages/
├─ config/
│  ├─ package.json
│  ├─ tsconfig.json
│  └─ src/
│     ├─ env/
│     ├─ polling/
│     └─ runtime/
├─ shared/
│  ├─ package.json
│  ├─ tsconfig.json
│  └─ src/
│     ├─ constants/
│     ├─ mappers/
│     ├─ utils/
│     └─ validators/
└─ types/
   ├─ package.json
   ├─ tsconfig.json
   └─ src/
      ├─ agent.ts
      ├─ api.ts
      ├─ index.ts
      ├─ inquiry.ts
      ├─ job.ts
      ├─ reply.ts
      └─ site.ts
```

## 3. 기존 web 또는 frontend 관련 앱 구조

### 결론

현재 저장소에는 Next.js App Router 기반 웹앱이나 일반적인 `apps/web` 앱이 없습니다.

- `apps/web` 없음
- `next.config.*` 없음
- `tailwind.config.*` 없음
- `postcss.config.*` 없음
- `app/layout.tsx`, `app/page.tsx`, `src/app/*` 계열 없음

즉, PWA는:
- 새 `apps/web`를 만드는 방식
- 또는 기존 `apps/mobile`/`apps/extension`와 별도로 웹앱을 추가하는 방식
중 하나로 판단하는 것이 자연스럽습니다.

### 참고 가능한 프론트 성격 앱

#### `apps/mobile`

역할 문서:

```md
# apps/mobile

## 역할

iOS 우선 React Native 클라이언트입니다. 문의 목록·상세·답장 작성·설정을 제공합니다.

## 예정 코드

화면, 네비게이션, API 클라이언트, 푸시, 전역 스토어.

## 다른 폴더와의 관계

- `apps/api`: REST 등 백엔드
- `packages/types`: DTO·열거형 공유
- `ios`, `android`: 네이티브 프로젝트 훅
```

구조:

```text
apps/mobile/
├─ android/
├─ ios/
├─ src/
│  ├─ api/
│  ├─ components/
│  ├─ constants/
│  ├─ hooks/
│  ├─ navigation/
│  ├─ push/
│  ├─ screens/
│  ├─ services/
│  ├─ store/
│  └─ utils/
├─ package.json
└─ tsconfig.json
```

주의:
- 실제 RN 앱 코드는 아직 placeholder 성격이 강합니다.
- `layout/page` 파일 체계는 없습니다.

#### `apps/extension`

역할 문서:

```md
# apps/extension

## 역할

웹 자동화를 수행하는 Chrome 확장 프로그램 패키지입니다. 백그라운드·콘텐츠 스크립트와 사이트별 어댑터로 구성됩니다.

## 예정 코드

Service worker, content scripts, 사이트 A/B/C 전용 DOM·네트워크 어댑터, 감지·보정·답장 흐름, 팝업·옵션 UI.

## 다른 폴더와의 관계

- `packages/types`: 문의·답장 등 공유 타입
- `apps/api`: 인증·문의 동기화 등 REST 연동
- `infra`: 로컬 API URL 등 개발 환경
```

구조:

```text
apps/extension/
├─ fixtures/
├─ public/
├─ src/
│  ├─ background/
│  ├─ content/
│  ├─ options/
│  └─ popup/
├─ manifest.json
├─ package.json
└─ tsconfig.json
```

주의:
- 이것은 웹앱이 아니라 Chrome 확장 프로그램입니다.
- App Router, SSR, route segment 구조는 없습니다.

## 4. 공통 설정 파일 전문

### 4.1 루트 `package.json`

```json
{
  "name": "customer-inquiry-automation",
  "private": true,
  "packageManager": "pnpm@9.15.0",
  "scripts": {
    "dev:api": "pnpm --filter @customer-inquiry-automation/api dev",
    "dev:worker": "pnpm --filter @customer-inquiry-automation/worker dev",
    "worker:sim": "pnpm --filter @customer-inquiry-automation/worker run sim",
    "worker:myshop:mock": "pnpm --filter @customer-inquiry-automation/worker run sim -- --myshop-bridge-mode=mock",
    "worker:myshop:http": "pnpm --filter @customer-inquiry-automation/worker run sim -- --myshop-bridge-mode=http",
    "bridge:stub": "pnpm --filter @customer-inquiry-automation/worker run bridge:stub",
    "bridge:dev": "pnpm --filter @customer-inquiry-automation/bridge-server run dev",
    "bridge:start": "pnpm --filter @customer-inquiry-automation/bridge-server run start",
    "worker:bridge": "pnpm worker:myshop:http",
    "worker:myshop:dev": "pnpm worker:myshop:http -- --bridge-base-url=http://127.0.0.1:3020",
    "docker:up": "docker compose -f infra/docker/compose/docker-compose.yml up --build",
    "docker:down": "docker compose -f infra/docker/compose/docker-compose.yml down",
    "docker:logs": "docker compose -f infra/docker/compose/docker-compose.yml logs -f",
    "docker:ps": "docker compose -f infra/docker/compose/docker-compose.yml ps",
    "docker:build": "docker compose -f infra/docker/compose/docker-compose.yml build",
    "docker:restart": "docker compose -f infra/docker/compose/docker-compose.yml down && docker compose -f infra/docker/compose/docker-compose.yml up --build",
    "docker:dev:up": "docker compose -f infra/docker/compose/docker-compose.yml -f infra/docker/compose/docker-compose.dev.yml up --build",
    "docker:dev:down": "docker compose -f infra/docker/compose/docker-compose.yml -f infra/docker/compose/docker-compose.dev.yml down",
    "docker:dev:logs": "docker compose -f infra/docker/compose/docker-compose.yml -f infra/docker/compose/docker-compose.dev.yml logs -f",
    "docker:dev:ps": "docker compose -f infra/docker/compose/docker-compose.yml -f infra/docker/compose/docker-compose.dev.yml ps",
    "docker:dev:build": "docker compose -f infra/docker/compose/docker-compose.yml -f infra/docker/compose/docker-compose.dev.yml build",
    "docker:dev:restart": "docker compose -f infra/docker/compose/docker-compose.yml -f infra/docker/compose/docker-compose.dev.yml down && docker compose -f infra/docker/compose/docker-compose.yml -f infra/docker/compose/docker-compose.dev.yml up --build",
    "docker:prod:up": "docker compose -f infra/docker/compose/docker-compose.yml -f infra/docker/compose/docker-compose.prod.yml up -d --build",
    "docker:prod:down": "docker compose -f infra/docker/compose/docker-compose.yml -f infra/docker/compose/docker-compose.prod.yml down",
    "docker:prod:logs": "docker compose -f infra/docker/compose/docker-compose.yml -f infra/docker/compose/docker-compose.prod.yml logs -f",
    "docker:prod:ps": "docker compose -f infra/docker/compose/docker-compose.yml -f infra/docker/compose/docker-compose.prod.yml ps",
    "docker:prod:build": "docker compose -f infra/docker/compose/docker-compose.yml -f infra/docker/compose/docker-compose.prod.yml build"
  }
}
```

### 4.2 `pnpm-workspace.yaml`

```yaml
packages:
  - "apps/*"
  - "packages/*"
```

### 4.3 `tsconfig.json` 파일들

#### `apps/api/tsconfig.json`

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "CommonJS",
    "moduleResolution": "Node",
    "strict": true,
    "skipLibCheck": true,
    "outDir": "dist",
    "rootDir": "."
  },
  "include": ["main.ts", "src/**/*.ts"]
}
```

#### `apps/worker/tsconfig.json`

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "CommonJS",
    "moduleResolution": "Node",
    "strict": true,
    "skipLibCheck": true,
    "outDir": "dist",
    "rootDir": "src"
  },
  "include": ["src/**/*.ts"]
}
```

#### `apps/bridge-server/tsconfig.json`

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "CommonJS",
    "moduleResolution": "Node",
    "outDir": "dist",
    "rootDir": "src",
    "strict": true,
    "skipLibCheck": true,
    "esModuleInterop": true
  },
  "include": ["src/**/*.ts"]
}
```

#### `apps/mobile/tsconfig.json`

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "strict": true,
    "skipLibCheck": true,
    "noEmit": true,
    "jsx": "react-jsx"
  },
  "include": ["src"]
}
```

#### `apps/extension/tsconfig.json`

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ES2022",
    "lib": ["ES2022", "DOM"],
    "outDir": "dist",
    "rootDir": "src",
    "strict": true,
    "skipLibCheck": true,
    "moduleResolution": "Bundler"
  },
  "include": ["src/**/*.ts"],
  "exclude": ["src/content/**"]
}
```

#### `packages/config/tsconfig.json`

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "strict": true,
    "skipLibCheck": true,
    "noEmit": true,
    "rootDir": "src"
  },
  "include": ["src"]
}
```

#### `packages/shared/tsconfig.json`

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "strict": true,
    "skipLibCheck": true,
    "noEmit": true,
    "rootDir": "src"
  },
  "include": ["src"]
}
```

#### `packages/types/tsconfig.json`

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "declaration": true,
    "strict": true,
    "skipLibCheck": true,
    "outDir": "dist",
    "rootDir": "src"
  },
  "include": ["src"]
}
```

### 4.4 `next.config.*`

없음

### 4.5 `tailwind.config.*`

없음

### 4.6 `postcss.config.*`

없음

### 4.7 ESLint 설정

없음

### 4.8 Prettier 설정

없음

## 5. 앱/패키지 `package.json` 발췌

### `apps/mobile/package.json`

```json
{
  "name": "@customer-inquiry-automation/mobile",
  "version": "0.0.0",
  "private": true,
  "scripts": {}
}
```

### `apps/extension/package.json`

```json
{
  "name": "@customer-inquiry-automation/extension",
  "version": "0.0.0",
  "private": true,
  "scripts": {
    "build": "tsc && esbuild src/content/myshopContentMain.ts --bundle --outfile=dist/content/myshopContent.js --format=iife --platform=browser"
  },
  "devDependencies": {
    "@types/chrome": "^0.0.287",
    "esbuild": "^0.25.0",
    "typescript": "^5.7.2"
  }
}
```

### `apps/api/package.json`

```json
{
  "name": "@customer-inquiry-automation/api",
  "version": "0.0.0",
  "private": true,
  "scripts": {
    "dev": "tsc && node dist/main.js",
    "build": "tsc",
    "start": "node dist/main.js"
  },
  "dependencies": {
    "@customer-inquiry-automation/types": "workspace:*",
    "pg": "^8.13.1"
  },
  "devDependencies": {
    "@types/pg": "^8.11.10",
    "@types/node": "^22.10.0",
    "typescript": "^5.7.2"
  }
}
```

### `apps/worker/package.json`

```json
{
  "name": "@customer-inquiry-automation/worker",
  "version": "0.0.0",
  "private": true,
  "scripts": {
    "dev": "tsc && node dist/main.js",
    "build": "tsc",
    "start": "node dist/main.js",
    "sim": "tsc && node dist/main.js",
    "myshop:mock": "tsc && node dist/main.js -- --myshop-bridge-mode=mock",
    "myshop:http": "tsc && node dist/main.js -- --myshop-bridge-mode=http",
    "bridge:stub": "tsc && node dist/dev-bridge/server.js"
  },
  "dependencies": {
    "@supabase/supabase-js": "^2.49.1"
  },
  "devDependencies": {
    "@types/node": "^22.10.0",
    "typescript": "^5.7.2"
  }
}
```

### `apps/bridge-server/package.json`

```json
{
  "name": "@customer-inquiry-automation/bridge-server",
  "version": "0.0.0",
  "private": true,
  "scripts": {
    "build": "tsc",
    "start": "node dist/main.js",
    "dev": "tsc && node dist/main.js"
  },
  "dependencies": {
    "ws": "^8.18.0"
  },
  "devDependencies": {
    "@types/node": "^22.10.0",
    "@types/ws": "^8.5.13",
    "typescript": "^5.7.2"
  }
}
```

### `packages/types/package.json`

```json
{
  "name": "@customer-inquiry-automation/types",
  "version": "0.0.0",
  "private": true,
  "main": "./src/index.ts",
  "types": "./src/index.ts",
  "scripts": {}
}
```

### `packages/config/package.json`

```json
{
  "name": "@customer-inquiry-automation/config",
  "version": "0.0.0",
  "private": true,
  "scripts": {}
}
```

## 6. 현재 Docker 실행 관련 파일

### 파일 위치

- `infra/docker/compose/docker-compose.yml`
- `infra/docker/compose/docker-compose.dev.yml`
- `infra/docker/compose/docker-compose.prod.yml`
- `apps/api/Dockerfile`
- `apps/worker/Dockerfile`

### `infra/docker/compose/docker-compose.yml`

```yaml
name: customer-inquiry-automation

services:
  db:
    image: postgres:16-alpine
    container_name: cia-db
    restart: unless-stopped
    environment:
      POSTGRES_DB: ${DB_NAME:-customer_inquiry_automation}
      POSTGRES_USER: ${DB_USER:-postgres}
      POSTGRES_PASSWORD: ${DB_PASSWORD:-postgres}
    ports:
      - "${DB_PORT:-5432}:5432"
    volumes:
      - customer_inquiry_postgres_data:/var/lib/postgresql/data
    healthcheck:
      test:
        [
          "CMD-SHELL",
          "pg_isready -U ${DB_USER:-postgres} -d ${DB_NAME:-customer_inquiry_automation}",
        ]
      interval: 10s
      timeout: 5s
      retries: 5
      start_period: 10s
    networks:
      - app_net

  api:
    build:
      context: ../../../
      dockerfile: apps/api/Dockerfile
    container_name: cia-api
    restart: unless-stopped
    depends_on:
      db:
        condition: service_healthy
    environment:
      BACKEND_PORT: ${BACKEND_PORT:-3001}
      LOG_LEVEL: ${LOG_LEVEL:-debug}
      APP_VERSION: ${APP_VERSION:-dev}
      DATABASE_URL: postgresql://${DB_USER:-postgres}:${DB_PASSWORD:-postgres}@db:5432/${DB_NAME:-customer_inquiry_automation}
    ports:
      - "${BACKEND_PORT:-3001}:3001"
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:3001/health"]
      interval: 10s
      timeout: 5s
      retries: 5
      start_period: 20s
    networks:
      - app_net

  worker:
    build:
      context: ../../../
      dockerfile: apps/worker/Dockerfile
    container_name: cia-worker
    restart: unless-stopped
    depends_on:
      api:
        condition: service_healthy
    environment:
      NODE_ENV: ${NODE_ENV:-production}
      APP_VERSION: ${APP_VERSION:-dev}
      LOG_LEVEL: ${LOG_LEVEL:-debug}
      WORKER_PORT: ${WORKER_PORT:-4001}
      WORKER_AGENT_ID: ${WORKER_AGENT_ID:-local-docker-worker}
      BACKEND_BASE_URL: http://api:3001
      WORKER_POLL_INTERVAL_MS: ${WORKER_POLL_INTERVAL_MS:-5000}
      WORKER_POLLING_INTERVAL_MS: ${WORKER_POLLING_INTERVAL_MS:-5000}
      WORKER_HEARTBEAT_INTERVAL_MS: ${WORKER_HEARTBEAT_INTERVAL_MS:-30000}
      WORKER_STALE_THRESHOLD_MS: ${WORKER_STALE_THRESHOLD_MS:-300000}
      WORKER_MAX_RETRY_COUNT: ${WORKER_MAX_RETRY_COUNT:-5}
      WORKER_RETRY_BASE_DELAY_MS: ${WORKER_RETRY_BASE_DELAY_MS:-5000}
      WORKER_RETRY_MAX_DELAY_MS: ${WORKER_RETRY_MAX_DELAY_MS:-300000}
      WORKER_NAME: ${WORKER_NAME:-docker-worker}
      WORKER_MYSHOP_BRIDGE_MODE: ${WORKER_MYSHOP_BRIDGE_MODE:-mock}
      WORKER_MYSHOP_MOCK_RESULT: ${WORKER_MYSHOP_MOCK_RESULT:-success}
      WORKER_BRIDGE_TIMEOUT_MS: ${WORKER_BRIDGE_TIMEOUT_MS:-15000}
      WORKER_TRACE_ID_ENABLED: ${WORKER_TRACE_ID_ENABLED:-true}
      WORKER_SUPABASE_URL: ${WORKER_SUPABASE_URL:-}
      WORKER_SUPABASE_KEY: ${WORKER_SUPABASE_KEY:-}
    ports:
      - "${WORKER_PORT:-4001}:4001"
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:4001/health"]
      interval: 10s
      timeout: 5s
      retries: 5
      start_period: 20s
    networks:
      - app_net

networks:
  app_net:
    driver: bridge

volumes:
  customer_inquiry_postgres_data:
```

### `infra/docker/compose/docker-compose.dev.yml`

```yaml
services:
  api:
    env_file:
      - path: ../../../.env
        required: false
      - path: ../../../.env.dev
        required: false
    volumes:
      - ../../../:/app
      - api_root_node_modules:/app/node_modules
      - api_app_node_modules:/app/apps/api/node_modules
    environment:
      NODE_ENV: development
      APP_VERSION: dev
      LOG_LEVEL: debug

  worker:
    env_file:
      - path: ../../../.env
        required: false
      - path: ../../../.env.dev
        required: false
    volumes:
      - ../../../:/app
      - worker_root_node_modules:/app/node_modules
      - worker_app_node_modules:/app/apps/worker/node_modules
    environment:
      NODE_ENV: development
      APP_VERSION: dev
      LOG_LEVEL: debug
      WORKER_AGENT_ID: ${WORKER_AGENT_ID:-local-dev-worker}

volumes:
  api_root_node_modules:
  api_app_node_modules:
  worker_root_node_modules:
  worker_app_node_modules:
```

### `infra/docker/compose/docker-compose.prod.yml`

```yaml
services:
  db:
    profiles: ["local-db"]
    restart: always

  api:
    restart: always
    depends_on:
      db:
        condition: service_started
        required: false
    environment:
      NODE_ENV: production
      APP_VERSION: ${APP_VERSION:-prod}
      LOG_LEVEL: ${LOG_LEVEL:-info}
      BACKEND_PORT: ${BACKEND_PORT:-3001}
      DATABASE_URL: ${DATABASE_URL:?DATABASE_URL is required for production}
    ports:
      - "${BACKEND_PORT:-3001}:3001"

  worker:
    restart: always
    environment:
      NODE_ENV: production
      APP_VERSION: ${APP_VERSION:-prod}
      LOG_LEVEL: ${LOG_LEVEL:-info}
      WORKER_PORT: ${WORKER_PORT:-4001}
      WORKER_AGENT_ID: ${WORKER_AGENT_ID:?WORKER_AGENT_ID is required for production}
      BACKEND_BASE_URL: ${BACKEND_BASE_URL:-http://api:3001}
      WORKER_POLL_INTERVAL_MS: ${WORKER_POLL_INTERVAL_MS:-5000}
      WORKER_POLLING_INTERVAL_MS: ${WORKER_POLLING_INTERVAL_MS:-5000}
      WORKER_HEARTBEAT_INTERVAL_MS: ${WORKER_HEARTBEAT_INTERVAL_MS:-30000}
      WORKER_STALE_THRESHOLD_MS: ${WORKER_STALE_THRESHOLD_MS:-300000}
      WORKER_MAX_RETRY_COUNT: ${WORKER_MAX_RETRY_COUNT:-5}
      WORKER_RETRY_BASE_DELAY_MS: ${WORKER_RETRY_BASE_DELAY_MS:-5000}
      WORKER_RETRY_MAX_DELAY_MS: ${WORKER_RETRY_MAX_DELAY_MS:-300000}
      WORKER_NAME: ${WORKER_NAME:-prod-worker}
      WORKER_MYSHOP_BRIDGE_MODE: ${WORKER_MYSHOP_BRIDGE_MODE:-mock}
      WORKER_MYSHOP_MOCK_RESULT: ${WORKER_MYSHOP_MOCK_RESULT:-success}
      WORKER_BRIDGE_TIMEOUT_MS: ${WORKER_BRIDGE_TIMEOUT_MS:-15000}
      WORKER_TRACE_ID_ENABLED: ${WORKER_TRACE_ID_ENABLED:-true}
      WORKER_SUPABASE_URL: ${WORKER_SUPABASE_URL:-}
      WORKER_SUPABASE_KEY: ${WORKER_SUPABASE_KEY:-}
    ports:
      - "${WORKER_PORT:-4001}:4001"
```

### `apps/api/Dockerfile`

```dockerfile
# syntax=docker/dockerfile:1.7

FROM node:20-alpine AS base
WORKDIR /app
RUN apk add --no-cache libc6-compat curl
RUN corepack enable

COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY apps/api/package.json ./apps/api/package.json
COPY packages ./packages
COPY apps/api ./apps/api

RUN pnpm install --filter @customer-inquiry-automation/api... --frozen-lockfile=false

FROM base AS build
WORKDIR /app
RUN pnpm --filter @customer-inquiry-automation/api build

FROM node:20-alpine AS prod
WORKDIR /app
RUN apk add --no-cache curl
RUN corepack enable

COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY apps/api/package.json ./apps/api/package.json
COPY packages ./packages
COPY --from=build /app/apps/api/dist ./apps/api/dist
COPY --from=base /app/node_modules ./node_modules
COPY --from=base /app/apps/api/node_modules ./apps/api/node_modules

ENV NODE_ENV=production
ENV BACKEND_PORT=3001

WORKDIR /app/apps/api
EXPOSE 3001
CMD ["node", "dist/main.js"]
```

### `apps/worker/Dockerfile`

```dockerfile
# syntax=docker/dockerfile:1.7

FROM node:20-alpine AS base
WORKDIR /app
RUN apk add --no-cache libc6-compat curl
RUN corepack enable

COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY apps/worker/package.json ./apps/worker/package.json
COPY packages ./packages
COPY apps/worker ./apps/worker

RUN pnpm install --filter @customer-inquiry-automation/worker... --frozen-lockfile=false

FROM base AS build
WORKDIR /app
RUN pnpm --filter @customer-inquiry-automation/worker build

FROM node:20-alpine AS prod
WORKDIR /app
RUN apk add --no-cache curl
RUN corepack enable

COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY apps/worker/package.json ./apps/worker/package.json
COPY packages ./packages
COPY --from=build /app/apps/worker/dist ./apps/worker/dist
COPY --from=base /app/node_modules ./node_modules
COPY --from=base /app/apps/worker/node_modules ./apps/worker/node_modules

ENV NODE_ENV=production
ENV WORKER_PORT=4001

WORKDIR /app/apps/worker
EXPOSE 4001
CMD ["node", "dist/main.js"]
```

### 리버스 프록시 관련 설정

- Nginx 설정 파일 없음
- Caddy 설정 파일 없음
- reverse proxy 문서 언급은 있으나 실제 설정 파일은 없음

## 7. 환경변수 관련 파일명과 예시 키 목록

### 파일명

- `.env.example`
- `.env.dev.example`
- `infra/env/api.env.example`
- `infra/env/db.env.example`
- `infra/env/worker.env.example`
- `docs/env-contract.md`

### `.env.example`

```dotenv
# ----------------------------------
# Common
# ----------------------------------
NODE_ENV=development
APP_VERSION=dev
LOG_LEVEL=debug

# ----------------------------------
# API
# ----------------------------------
BACKEND_PORT=3001
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/customer_inquiry_automation

# ----------------------------------
# Worker
# ----------------------------------
WORKER_PORT=4001
WORKER_AGENT_ID=local-worker
WORKER_NAME=default-worker

# Worker -> API
BACKEND_BASE_URL=http://localhost:3001

# Legacy alias (deprecated)
# WORKER_BASE_URL=http://localhost:3001

# Polling / heartbeat / recovery
# - WORKER_POLL_INTERVAL_MS: jobs pull loop
# - WORKER_POLLING_INTERVAL_MS: execution pipeline loop
WORKER_POLL_INTERVAL_MS=5000
WORKER_POLLING_INTERVAL_MS=5000
WORKER_HEARTBEAT_INTERVAL_MS=30000
WORKER_STALE_THRESHOLD_MS=300000
WORKER_MAX_RETRY_COUNT=5
WORKER_RETRY_BASE_DELAY_MS=5000
WORKER_RETRY_MAX_DELAY_MS=300000

# Legacy alias (deprecated)
# WORKER_EXECUTION_POLL_INTERVAL_MS=5000

# Worker execution / bridge
WORKER_MYSHOP_BRIDGE_MODE=mock
WORKER_MYSHOP_MOCK_RESULT=success
WORKER_BRIDGE_TIMEOUT_MS=15000
WORKER_TRACE_ID_ENABLED=true

# Optional Supabase execution pipeline
WORKER_SUPABASE_URL=
WORKER_SUPABASE_KEY=

# Optional provider API
WORKER_MYSHOP_API_BASE_URL=
WORKER_MYSHOP_API_KEY=
WORKER_MYSHOP_REQUEST_TIMEOUT_MS=10000
WORKER_MYSHOP_EXECUTE_PATH=/executions/dispatch
WORKER_MYSHOP_HEALTHCHECK_PATH=/healthcheck

# Optional HTTP bridge
WORKER_BRIDGE_BASE_URL=

# ----------------------------------
# Local Postgres (Docker / local dev)
# ----------------------------------
DB_PORT=5432
DB_NAME=customer_inquiry_automation
DB_USER=postgres
DB_PASSWORD=postgres

# Not currently used in runtime code (kept for migration context only)
# API_BASE_URL=http://localhost:3001
# REDIS_URL=redis://localhost:6379
```

### `.env.dev.example`

```dotenv
# Docker compose dev override 기준 예시
# - base compose + docker-compose.dev.yml 조합에서 사용
# - 서비스 내부 통신은 service name(api/db)을 기준으로 설정

NODE_ENV=development
APP_VERSION=dev
LOG_LEVEL=debug

BACKEND_PORT=3001
WORKER_PORT=4001

DB_PORT=5432
DB_NAME=customer_inquiry_automation
DB_USER=postgres
DB_PASSWORD=postgres

WORKER_AGENT_ID=local-dev-worker
WORKER_NAME=local-dev-worker
BACKEND_BASE_URL=http://api:3001

WORKER_POLL_INTERVAL_MS=5000
WORKER_POLLING_INTERVAL_MS=5000
WORKER_HEARTBEAT_INTERVAL_MS=30000
WORKER_STALE_THRESHOLD_MS=300000
WORKER_MAX_RETRY_COUNT=5
WORKER_RETRY_BASE_DELAY_MS=5000
WORKER_RETRY_MAX_DELAY_MS=300000

WORKER_MYSHOP_BRIDGE_MODE=mock
WORKER_MYSHOP_MOCK_RESULT=success
WORKER_BRIDGE_TIMEOUT_MS=15000
WORKER_TRACE_ID_ENABLED=true

WORKER_SUPABASE_URL=
WORKER_SUPABASE_KEY=
```

### env loader / runtime config 유틸

#### `apps/worker/src/config.ts`

역할:
- CLI 인자 + `process.env`에서 런타임 설정을 읽음
- `WORKER_AGENT_ID`, `BACKEND_BASE_URL` 등 주요 worker 설정 파싱
- `loadConfig()`가 worker runtime config 진입점

대표 발췌:

```ts
export function loadConfig(): WorkerConfig {
  const cli = parseCliArgs();

  const agentId = pick(cli, ["agent-id", "agentid"], "WORKER_AGENT_ID");
  if (!agentId || agentId.trim() === "") {
    throw new Error(
      "Missing required agentId. Set WORKER_AGENT_ID or pass --agent-id=<uuid> (non-empty)."
    );
  }

  const baseUrlRaw =
    pick(cli, ["base-url", "baseurl"], "WORKER_BASE_URL") ??
    process.env.BACKEND_BASE_URL ??
    "http://localhost:3001";
  const baseUrl = baseUrlRaw.replace(/\/$/, "");

  // ...
}
```

#### `apps/bridge-server/src/config.ts`

역할:
- `BRIDGE_SERVER_PORT`, `PORT`, `BRIDGE_TOKEN`, `BRIDGE_EXECUTE_TIMEOUT_MS` 로딩

```ts
export function loadConfig(): BridgeServerConfig {
  const port = Number.parseInt(process.env.BRIDGE_SERVER_PORT ?? process.env.PORT ?? "3020", 10);
  const tokenRaw = process.env.BRIDGE_TOKEN;
  const bridgeToken =
    tokenRaw !== undefined && String(tokenRaw).trim() !== "" ? String(tokenRaw).trim() : undefined;
  const defaultExecuteTimeoutMs = Number.parseInt(
    process.env.BRIDGE_EXECUTE_TIMEOUT_MS ?? "30000",
    10
  );
  return {
    port: Number.isFinite(port) && port > 0 ? port : 3020,
    bridgeToken,
    defaultExecuteTimeoutMs:
      Number.isFinite(defaultExecuteTimeoutMs) && defaultExecuteTimeoutMs > 0
        ? defaultExecuteTimeoutMs
        : 30_000,
  };
}
```

#### `apps/api/main.ts`

역할:
- `BACKEND_PORT`, `LOG_LEVEL`, `APP_VERSION`, `NODE_ENV`를 직접 읽음

```ts
const port = Number(process.env.BACKEND_PORT) || 3001;
const logLevel = process.env.LOG_LEVEL ?? "info";
const version = process.env.APP_VERSION ?? process.env.NODE_ENV ?? "dev";
```

#### `packages/config/src/index.ts`

현 상태:

```ts
// config 패키지 진입 — 이후 PR에서 export를 추가합니다.
```

즉, 현재는 중앙 env/config 패키지보다는 앱별 `process.env` 직접 로딩이 중심입니다.

## 8. 기존 iOS 앱 설계 / 화면 / 도메인 / DTO / UseCase 요약

### iOS 앱 루트 구조

```text
ios-app/
├─ App/
│  ├─ AutomationApp.swift
│  ├─ AppContainer.swift
│  ├─ AppEnvironment.swift
│  └─ AppRouter.swift
├─ Core/
│  ├─ Network/
│  ├─ Storage/
│  ├─ UI/
│  └─ Utils/
├─ Data/
│  ├─ DTOs/
│  ├─ Mappers/
│  ├─ Repositories/
│  └─ Services/
├─ Domain/
│  ├─ Entities/
│  ├─ Repositories/
│  └─ UseCases/
└─ Features/
   ├─ Common/
   ├─ Drafts/
   ├─ Home/
   ├─ Inquiries/
   │  ├─ Components/
   │  ├─ InquiryDetail/
   │  └─ InquiryList/
   ├─ Jobs/
   ├─ Root/
   ├─ Settings/
   └─ Splash/
```

### App / Routing / DI

- `ios-app/App/AutomationApp.swift`
  - 앱 진입점
  - `AppContainer.bootstrap()` 생성 후 `RootView(container:)` 주입
- `ios-app/App/AppContainer.swift`
  - `settingsStore -> baseURL -> APIClient -> Services -> Repositories -> UseCases` 조립
- `ios-app/App/AppRouter.swift`
  - `AppRoute`
    - `splash`
    - `home`
    - `settings`
    - `inquiries`
    - `inquiryDetail(id: String)`

### 화면 구조

#### InquiryList

- `ios-app/Features/Inquiries/InquiryList/InquiryListView.swift`
- `ios-app/Features/Inquiries/InquiryList/InquiryListViewModel.swift`
- `ios-app/Features/Inquiries/Components/InquiryRowView.swift`
- `ios-app/Features/Inquiries/Components/InquiryStatusBadge.swift`

구성:
- 목록 로딩
- 에러 상태
- 빈 상태
- pull-to-refresh
- row 탭 시 `inquiryDetail(id:)`로 이동

#### InquiryDetail

- `ios-app/Features/Inquiries/InquiryDetail/InquiryDetailView.swift`
- `ios-app/Features/Inquiries/InquiryDetail/InquiryDetailViewModel.swift`
- `ios-app/Features/Inquiries/Components/InquiryMetaSection.swift`
- `ios-app/Features/Inquiries/Components/InquiryContentSection.swift`
- `ios-app/Features/Inquiries/Components/LatestDraftCard.swift`
- `ios-app/Features/Inquiries/Components/LatestJobCard.swift`
- `ios-app/Features/Inquiries/Components/InquiryActionSection.swift`

구성:
- 문의 메타 정보
- 본문
- 최신 초안 요약
- 최신 job 요약
- 다음 PR 연결용 액션 버튼

#### Draft

- Domain / DTO / UseCase는 준비되어 있음
- 화면은 아직 없음
- placeholder:
  - `ios-app/Features/Drafts/DraftsFeaturePlaceholder.swift`

준비된 계층:
- DTO
  - `ios-app/Data/DTOs/ReplyDTOs.swift`
- Mapper
  - `ios-app/Data/Mappers/DraftMapper.swift`
- Service
  - `ios-app/Data/Services/DraftAPIService.swift`
- Repository
  - `ios-app/Domain/Repositories/DraftRepository.swift`
  - `ios-app/Data/Repositories/DraftRepositoryImpl.swift`
- UseCase
  - `ios-app/Domain/UseCases/FetchDraftsUseCase.swift`
  - `ios-app/Domain/UseCases/SaveDraftUseCase.swift`

#### Job

- Domain / DTO / UseCase는 준비되어 있음
- 전용 화면은 아직 없음
- placeholder:
  - `ios-app/Features/Jobs/JobsFeaturePlaceholder.swift`

준비된 계층:
- DTO
  - `ios-app/Data/DTOs/JobDTOs.swift`
- Mapper
  - `ios-app/Data/Mappers/JobMapper.swift`
- Service
  - `ios-app/Data/Services/JobAPIService.swift`
- Repository
  - `ios-app/Domain/Repositories/JobRepository.swift`
  - `ios-app/Data/Repositories/JobRepositoryImpl.swift`
- UseCase
  - `ios-app/Domain/UseCases/CreateSendJobUseCase.swift`
  - `ios-app/Domain/UseCases/FetchJobStatusUseCase.swift`

#### Settings

- `ios-app/Features/Settings/SettingsView.swift`
- `ios-app/Features/Settings/SettingsViewModel.swift`
- `ios-app/Core/Storage/AppSettingsStore.swift`
- `ios-app/Core/Storage/UserDefaultsAppSettingsStore.swift`

구성:
- `apiBaseURL`
- `operatorId`
- `pushToken`
- `lastRegisteredPushToken`

Root 분기:
- 설정 비어 있으면 `Settings`
- 설정 있으면 `Home`

### DTO / Domain / Mapper

#### DTO

- `ios-app/Data/DTOs/CommonDTOs.swift`
- `ios-app/Data/DTOs/InquiryDTOs.swift`
- `ios-app/Data/DTOs/ReplyDTOs.swift`
- `ios-app/Data/DTOs/JobDTOs.swift`
- `ios-app/Data/DTOs/PushDTOs.swift`
- `ios-app/Data/DTOs/HealthDTOs.swift`

#### Domain Entities

- `ios-app/Domain/Entities/Inquiry.swift`
- `ios-app/Domain/Entities/InquiryDetail.swift`
- `ios-app/Domain/Entities/ReplyDraft.swift`
- `ios-app/Domain/Entities/ReplyJob.swift`
- `ios-app/Domain/Entities/SystemHealth.swift`

#### Mapper

- `ios-app/Data/Mappers/InquiryMapper.swift`
- `ios-app/Data/Mappers/DraftMapper.swift`
- `ios-app/Data/Mappers/JobMapper.swift`
- `ios-app/Data/Mappers/HealthMapper.swift`

### UseCase 목록

- `FetchInquiriesUseCase`
- `FetchInquiryDetailUseCase`
- `FetchDraftsUseCase`
- `SaveDraftUseCase`
- `CreateSendJobUseCase`
- `FetchJobStatusUseCase`
- `RegisterPushDeviceUseCase`
- `CheckSystemHealthUseCase`

### PWA 판단 메모

현재 저장소에는 Next.js 기반 웹앱이 없기 때문에 선택지는 사실상 두 가지입니다.

1. `apps/web`를 새로 생성해서 Next.js App Router PWA를 도입
2. 기존 `apps/mobile` placeholder 구조를 폐기/축소하고 웹앱을 별도 앱으로 신설

권장 판단:
- 웹앱이 없다면 `apps/web` 신설이 가장 깔끔합니다.
- iOS `ios-app`의 `Features / Domain / Data / Core` 레이어 구조와 `Endpoint`/DTO/UseCase 구성을 PWA 설계의 기준으로 삼기 좋습니다.

### 기획 근거 문서

`docs/api-mobile-extract.md`의 기획 발췌:

```md
### 반드시 들어가야 하는 화면 (1차 제안)

1. 문의 목록 화면 (`/inquiries`)
2. 문의 상세 화면 (`/inquiries/:id`)
3. 답변 초안 작성/저장 화면 (`/inquiries/:id/drafts`)
4. 전송 요청 및 job 상태 확인 화면 (`/inquiries/:id/send`, `/jobs/:id`)
5. (선택) 에이전트/연결 상태 요약 화면 (`/agents/*`, `job status`)

### TestFlight 1차 MVP 범위 (제안)

- 로그인/권한 체계 없이 내부 테스트용 최소 플로우 검증
- 문의 목록 조회 + 상세 조회
- 초안 저장/조회
- 전송 요청 생성 및 단건 job 상태 확인
- 기본 오류/로딩/재시도 UX
- Push 디바이스 토큰 등록 API 연동(`POST /push/devices`)은 가능하되, 실제 푸시 발송은 후속
```

## 9. 빠른 결론

- 현재 웹앱은 없음
- Next.js / App Router / Tailwind / PostCSS / ESLint / Prettier 설정도 없음
- 가장 자연스러운 PWA 도입 방식은 `apps/web` 신설
- PWA의 화면/도메인/DTO/UseCase 설계 기준은 `ios-app/`와 `docs/api-mobile-extract.md`
- 환경변수/런타임 구성 기준은 `.env.example`, `.env.dev.example`, `docs/env-contract.md`, `apps/*/config.ts`
