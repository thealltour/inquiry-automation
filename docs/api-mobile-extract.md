# API / Mobile 정보 발췌

아래는 요청하신 항목을 전체복사 가능한 형태로 정리한 문서입니다.

---

## 1) 현재 backend/api 관련

### backend/api 핵심 엔트리 및 라우트

===== FILE: apps/api/main.ts =====
import * as http from "node:http";
import { sendError } from "./src/common/errors";
import { buildHealthPayload, checkDbHealth } from "./src/common/health";
import { handleApiRequest } from "./src/app/routes";

/**
 * Runtime contract:
 * - BACKEND_PORT: API server port
 * - LOG_LEVEL: logging level
 * - WORKER_BASE_URL: worker internal URL (future Docker: http://worker:4001)
 */
const port = Number(process.env.BACKEND_PORT) || 3001;
const logLevel = process.env.LOG_LEVEL ?? "info";
const version = process.env.APP_VERSION ?? process.env.NODE_ENV ?? "dev";

function log(message: string) {
  console.log(`[api][${logLevel}] ${message}`);
}

const server = http.createServer(async (req, res) => {
  if (req.method === "GET" && req.url?.split("?")[0] === "/health") {
    const db = await checkDbHealth();
    const payload = buildHealthPayload({ db, version });

    if (db === "down") {
      log("health check failed: db unavailable");
    }

    res.writeHead(payload.ok ? 200 : 500, {
      "Content-Type": "application/json; charset=utf-8",
    });
    res.end(JSON.stringify(payload));
    return;
  }

  try {
    const handled = await handleApiRequest(req, res);
    if (!handled) {
      sendError(res, 404, "not_found", "The requested resource was not found");
    }
  } catch (e) {
    log(`unhandled error: ${String(e)}`);
    if (!res.headersSent) {
      sendError(res, 500, "internal_error", "An unexpected error occurred");
    }
  }
});

server.listen(port, "0.0.0.0", () => {
  log(`listening on ${port} (agents register/heartbeat + DB)`);
});
===== END FILE =====

===== FILE: apps/api/src/app/routes.ts =====
import type { IncomingMessage, ServerResponse } from "node:http";
import { sendError } from "../common/errors";
import type { RouteContext, RouteDef } from "./route-types";
import { agentsRouteDefs } from "../modules/agents/agents.routes";
import {
  inquiriesRouteDefsPartA,
  inquiriesRouteDefsPartB,
} from "../modules/inquiries/inquiries.routes";
import { repliesRouteDefs } from "../modules/replies/replies.routes";
import { jobsRouteDefs } from "../modules/jobs/jobs.routes";
import { pushRouteDefs } from "../modules/push/push.routes";

/**
 * 등록 순서가 매칭 우선순위입니다.
 * (예: `/inquiries/:id/drafts` 가 `/inquiries/:id` 보다 먼저와야 함)
 */
export const apiRouteDefs: RouteDef[] = [
  ...agentsRouteDefs,
  ...inquiriesRouteDefsPartA,
  ...repliesRouteDefs,
  ...inquiriesRouteDefsPartB,
  ...jobsRouteDefs,
  ...pushRouteDefs,
];

function readJsonBody(req: IncomingMessage): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on("data", (chunk) => chunks.push(Buffer.from(chunk)));
    req.on("end", () => {
      const raw = Buffer.concat(chunks).toString("utf8").trim();
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw) as unknown);
      } catch {
        reject(new Error("invalid_json"));
      }
    });
    req.on("error", reject);
  });
}

/**
 * `/health` 제외 API 라우팅. 처리했으면 true.
 */
export async function handleApiRequest(
  req: IncomingMessage,
  res: ServerResponse
): Promise<boolean> {
  const url = new URL(req.url || "/", "http://127.0.0.1");
  let pathname = url.pathname;
  if (pathname.length > 1 && pathname.endsWith("/")) {
    pathname = pathname.slice(0, -1);
  }

  let body: unknown = undefined;
  if (req.method !== "GET" && req.method !== "HEAD") {
    const ct = (req.headers["content-type"] || "").toLowerCase();
    if (ct.includes("application/json")) {
      try {
        body = await readJsonBody(req);
      } catch {
        sendError(res, 400, "invalid_json", "Request body must be valid JSON");
        return true;
      }
    }
  }

  for (const route of apiRouteDefs) {
    if (route.method !== req.method) continue;
    const params = route.match(pathname);
    if (params === null) continue;

    const ctx: RouteContext = {
      pathname,
      searchParams: url.searchParams,
      body,
      params,
    };

    await Promise.resolve(route.handler(req, res, ctx));
    return true;
  }

  return false;
}
===== END FILE =====

### iOS 앱이 사용할 가능성이 있는 API route 파일들

===== FILE: apps/api/src/modules/agents/agents.routes.ts =====
import type { RouteDef } from "../../app/route-types";
import * as agentsController from "./agents.controller";

export const agentsRouteDefs: RouteDef[] = [
  {
    method: "POST",
    match: (pathname) => (pathname === "/agents/register" ? {} : null),
    handler: agentsController.register,
  },
  {
    method: "POST",
    match: (pathname) => (pathname === "/agents/heartbeat" ? {} : null),
    handler: agentsController.heartbeat,
  },
];
===== END FILE =====

===== FILE: apps/api/src/modules/inquiries/inquiries.routes.ts =====
import type { RouteDef } from "../../app/route-types";
import * as inquiriesController from "./inquiries.controller";

function matchInquiryId(pathname: string): Record<string, string> | null {
  const m = /^\/inquiries\/([^/]+)$/.exec(pathname);
  if (!m) return null;
  return { inquiryId: m[1] };
}

/** detect + list — replies 라우트보다 먼저 등록 */
export const inquiriesRouteDefsPartA: RouteDef[] = [
  {
    method: "POST",
    match: (pathname) => (pathname === "/inquiries/detect" ? {} : null),
    handler: inquiriesController.detect,
  },
  {
    method: "GET",
    match: (pathname) => (pathname === "/inquiries" ? {} : null),
    handler: inquiriesController.list,
  },
];

/** GET /inquiries/:id — drafts 라우트 뒤에 등록 */
export const inquiriesRouteDefsPartB: RouteDef[] = [
  {
    method: "GET",
    match: matchInquiryId,
    handler: inquiriesController.getById,
  },
];
===== END FILE =====

===== FILE: apps/api/src/modules/replies/replies.routes.ts =====
import type { RouteDef } from "../../app/route-types";
import * as repliesController from "./replies.controller";

function matchInquiryDrafts(pathname: string): Record<string, string> | null {
  const m = /^\/inquiries\/([^/]+)\/drafts$/.exec(pathname);
  if (!m) return null;
  return { inquiryId: m[1] };
}

export const repliesRouteDefs: RouteDef[] = [
  {
    method: "GET",
    match: matchInquiryDrafts,
    handler: repliesController.listDrafts,
  },
  {
    method: "POST",
    match: matchInquiryDrafts,
    handler: repliesController.saveDraft,
  },
];
===== END FILE =====

===== FILE: apps/api/src/modules/jobs/jobs.routes.ts =====
import type { IncomingMessage, ServerResponse } from "node:http";
import type { RouteContext, RouteDef } from "../../app/route-types";
import * as jobsController from "./jobs.controller";

function matchInquirySend(pathname: string): Record<string, string> | null {
  const m = /^\/inquiries\/([^/]+)\/send$/.exec(pathname);
  if (!m) return null;
  return { inquiryId: m[1] };
}

function matchJobGet(pathname: string): Record<string, string> | null {
  const m = /^\/jobs\/([^/]+)$/.exec(pathname);
  if (!m || m[1] === "pull") return null;
  return { jobId: m[1] };
}

const pullRoute: RouteDef = {
  method: "GET",
  match: (pathname) => (pathname === "/jobs/pull" ? {} : null),
  handler: jobsController.pullJobs,
};

const sendRoute: RouteDef = {
  method: "POST",
  match: matchInquirySend,
  handler: jobsController.createSendJob,
};

const getJobRoute: RouteDef = {
  method: "GET",
  match: matchJobGet,
  handler: jobsController.getJob,
};

function jobActionHandler(
  req: IncomingMessage,
  res: ServerResponse,
  ctx: RouteContext
): void {
  const action = ctx.params.jobAction;
  if (action === "start") jobsController.startJob(req, res, ctx);
  else if (action === "success") jobsController.successJob(req, res, ctx);
  else if (action === "fail") jobsController.failJob(req, res, ctx);
}

const jobMutationRoute: RouteDef = {
  method: "POST",
  match: (pathname) => {
    const m = /^\/jobs\/([^/]+)\/(start|success|fail)$/.exec(pathname);
    if (!m) return null;
    return { jobId: m[1], jobAction: m[2] };
  },
  handler: jobActionHandler,
};

/** 순서: pull → POST send(문의) → GET job 단건 → POST job 액션 */
export const jobsRouteDefs: RouteDef[] = [
  pullRoute,
  sendRoute,
  getJobRoute,
  jobMutationRoute,
];
===== END FILE =====

===== FILE: apps/api/src/modules/push/push.routes.ts =====
import type { RouteDef } from "../../app/route-types";
import * as pushController from "./push.controller";

export const pushRouteDefs: RouteDef[] = [
  {
    method: "POST",
    match: (pathname) => (pathname === "/push/devices" ? {} : null),
    handler: pushController.registerDevice,
  },
];
===== END FILE =====

### 인증/토큰 관련 파일

> `apps/api/src` 기준 `auth`, `jwt`, `token` 네이밍의 인증 전용 파일은 발견되지 않았습니다.  
> 다만 iOS 푸시 디바이스 토큰 등록 관련 파일은 아래와 같습니다.

===== FILE: apps/api/src/modules/push/push.controller.ts =====
import type { IncomingMessage, ServerResponse } from "node:http";
import type { RouteContext } from "../../app/route-types";
import { sendJson } from "../../app/http-util";
import type {
  RegisterPushDeviceRequestDto,
  RegisterPushDeviceResponseDto,
} from "../../common/dto/common.dto";

/** TODO: repository — push_devices upsert by device_token */
export function registerDevice(
  _req: IncomingMessage,
  res: ServerResponse,
  ctx: RouteContext
): void {
  const _body = ctx.body as RegisterPushDeviceRequestDto;
  const payload: RegisterPushDeviceResponseDto = { ok: true };
  sendJson(res, 200, payload);
}
===== END FILE =====

===== FILE: apps/api/src/common/dto/common.dto.ts =====
/**
 * 공통 쿼리·응답 DTO (API JSON, camelCase).
 * DB 컬럼(snake_case)과의 매핑은 이후 repository 레이어에서 수행.
 */

export interface PaginationQueryDto {
  page?: number;
  pageSize?: number;
}

export interface PaginatedMetaDto {
  total: number;
  page: number;
  pageSize: number;
}

export interface PaginatedResponseDto<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ServerTimeDto {
  serverTime: string;
}

export interface OkDto {
  ok: true;
}

export interface ApiErrorDto {
  ok: false;
  error: string;
  message?: string;
}

/** POST /push/devices */
export interface RegisterPushDeviceRequestDto {
  deviceToken: string;
  platform?: "ios" | "android";
}

export type RegisterPushDeviceResponseDto = OkDto;
===== END FILE =====

---

## 2) 데이터 구조 관련

### jobs / inquiries / replies DTO

===== FILE: apps/api/src/common/dto/job.dto.ts =====
import type { ReplyJobStatus } from "@customer-inquiry-automation/types";

/** POST /inquiries/:id/send */
export interface CreateReplyJobRequestDto {
  replyText: string;
  /** 요청 주체(앱 사용자 등) — 검증만 수행, `reply_jobs` 스키마에는 없음 */
  requestedBy: string;
}

export interface ReplyJobItemDto {
  id: string;
  inquiryId: string;
  siteType: string;
  targetAgentId: string;
  replyText: string;
  status: ReplyJobStatus;
  queuedAt: string;
  startedAt: string | null;
  finishedAt: string | null;
  retryCount: number;
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateReplyJobResponseDto {
  job: ReplyJobItemDto;
  targetAgentId: string;
}

/** GET /jobs/:id */
export interface GetReplyJobResponseDto {
  job: ReplyJobItemDto;
}

/** GET /jobs/pull — query */
export interface PullReplyJobsQueryDto {
  agentId: string;
  siteType?: string;
  limit?: number;
}

export interface PullReplyJobsResponseDto {
  items: ReplyJobItemDto[];
}

/** POST /jobs/:id/start */
export interface JobStartRequestDto {
  agentId: string;
  startedAt?: string;
}

export interface JobAckResponseDto {
  ok: true;
}

/** POST /jobs/:id/success */
export interface JobExecutionSuccessRequestDto {
  agentId: string;
  finishedAt?: string;
  resultPayload?: Record<string, unknown>;
}

/** POST /jobs/:id/fail */
export interface JobExecutionFailRequestDto {
  agentId: string;
  finishedAt?: string;
  errorMessage: string;
  errorPayload?: Record<string, unknown>;
}
===== END FILE =====

===== FILE: apps/api/src/common/dto/inquiry.dto.ts =====
import type { InquiryStatus } from "@customer-inquiry-automation/types";
import type { PaginatedResponseDto } from "./common.dto";
import type { ReplyDraftItemDto } from "./reply.dto";
import type { ReplyJobItemDto } from "./job.dto";

/** POST /inquiries/detect */
export interface DetectInquiryRequestDto {
  siteType: string;
  externalInquiryId: string;
  customerName?: string;
  subject?: string;
  content?: string;
  receivedAt?: string;
  rawPayload?: Record<string, unknown>;
}

export interface DetectInquiryResponseDto {
  created: boolean;
  inquiryId: string;
  deduplicated: boolean;
}

/** GET /inquiries — query */
export interface ListInquiriesQueryDto {
  siteType?: string;
  status?: InquiryStatus;
  page?: number;
  pageSize?: number;
}

export interface InquiryListItemDto {
  id: string;
  siteType: string;
  externalInquiryId: string;
  customerName: string | null;
  subject: string | null;
  status: InquiryStatus;
  receivedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export type ListInquiriesResponseDto = PaginatedResponseDto<InquiryListItemDto>;

/** GET /inquiries/:id */
export interface InquiryDetailBlockDto {
  id: string;
  siteType: string;
  externalInquiryId: string;
  customerName: string | null;
  subject: string | null;
  content: string | null;
  status: InquiryStatus;
  receivedAt: string | null;
  detectedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface GetInquiryDetailResponseDto {
  inquiry: InquiryDetailBlockDto;
  latestDraft: ReplyDraftItemDto | null;
  latestJob: ReplyJobItemDto | null;
}
===== END FILE =====

===== FILE: apps/api/src/common/dto/reply.dto.ts =====
/** POST /inquiries/:id/drafts */
export interface SaveReplyDraftRequestDto {
  replyText: string;
  /** 작성 주체 식별(앱 사용자 등) — 필수, 공백 불가 */
  createdBy: string;
}

export interface ReplyDraftItemDto {
  id: string;
  inquiryId: string;
  siteType: string;
  replyText: string;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SaveReplyDraftResponseDto {
  draft: ReplyDraftItemDto;
}

/** GET /inquiries/:id/drafts */
export interface ListReplyDraftsResponseDto {
  items: ReplyDraftItemDto[];
}
===== END FILE =====

### 주요 응답 JSON 예시

#### 예시 1) 문의 목록 (`GET /inquiries`)
```json
{
  "items": [
    {
      "id": "inquiry-uuid",
      "siteType": "myshop",
      "externalInquiryId": "ext-123",
      "customerName": "홍길동",
      "subject": "배송 문의",
      "status": "pending",
      "receivedAt": "2026-04-15T00:00:00.000Z",
      "createdAt": "2026-04-15T00:00:00.000Z",
      "updatedAt": "2026-04-15T00:00:00.000Z"
    }
  ],
  "total": 1,
  "page": 1,
  "pageSize": 20
}
```

#### 예시 2) 초안 저장 (`POST /inquiries/:id/drafts`)
```json
{
  "draft": {
    "id": "draft-uuid",
    "inquiryId": "inquiry-uuid",
    "siteType": "myshop",
    "replyText": "안녕하세요. 확인 후 안내드리겠습니다.",
    "createdBy": "ios-user-1",
    "createdAt": "2026-04-15T00:00:00.000Z",
    "updatedAt": "2026-04-15T00:00:00.000Z"
  }
}
```

#### 예시 3) 전송 job 생성 (`POST /inquiries/:id/send`)
```json
{
  "job": {
    "id": "job-uuid",
    "inquiryId": "inquiry-uuid",
    "siteType": "myshop",
    "targetAgentId": "agent-uuid",
    "replyText": "답변 내용",
    "status": "queued",
    "queuedAt": "2026-04-15T00:00:00.000Z",
    "startedAt": null,
    "finishedAt": null,
    "retryCount": 0,
    "errorMessage": null,
    "createdAt": "2026-04-15T00:00:00.000Z",
    "updatedAt": "2026-04-15T00:00:00.000Z"
  },
  "targetAgentId": "agent-uuid"
}
```

### health 응답 예시

===== FILE: apps/api/src/common/health.ts =====
import { query } from "../db/pg";

export type HealthCheckStatus = "up" | "down";

export type HealthPayload = {
  ok: boolean;
  service: "api";
  timestamp: string;
  version: string;
  checks: {
    process: HealthCheckStatus;
    db: HealthCheckStatus;
  };
};

export async function checkDbHealth(): Promise<HealthCheckStatus> {
  try {
    await query("select 1 as ok");
    return "up";
  } catch {
    return "down";
  }
}

export function buildHealthPayload(params: {
  db: HealthCheckStatus;
  version: string;
}): HealthPayload {
  return {
    ok: params.db === "up",
    service: "api",
    timestamp: new Date().toISOString(),
    version: params.version,
    checks: {
      process: "up",
      db: params.db,
    },
  };
}
===== END FILE =====

성공 예시:
```json
{
  "ok": true,
  "service": "api",
  "timestamp": "2026-04-15T00:00:00.000Z",
  "version": "dev",
  "checks": {
    "process": "up",
    "db": "up"
  }
}
```

실패 예시:
```json
{
  "ok": false,
  "service": "api",
  "timestamp": "2026-04-15T00:00:00.000Z",
  "version": "dev",
  "checks": {
    "process": "up",
    "db": "down"
  }
}
```

---

## 3) 앱 목적 관련 기획 정보 (현재 문서 기준 정리)

> 아래는 저장소 `README.md`의 목적/흐름을 기반으로 정리한 기획 초안입니다.

### 앱이 필요한 이유

- 문의 자동화 파이프라인에서 **모바일 사용자(iOS 앱)**가 문의를 조회하고 답안을 작성/전송 요청할 수 있어야 함
- 운영자가 PC 백오피스에 고정되지 않고 모바일에서 빠르게 처리할 수 있도록 하는 목적
- 익스텐션 기반 자동 전송(에이전트 실행)과 앱 기반 검수/작성 단계를 연결하기 위함

### 주요 사용자

- CS/운영 담당자(문의 확인 및 답변 작성)
- 관리자/리더(전송 상태 추적, 실패 재시도 판단)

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

---

## 참고

- 주요 근거 문서: `README.md`, `apps/api/src/app/routes.ts`, `apps/api/src/common/dto/*.ts`
