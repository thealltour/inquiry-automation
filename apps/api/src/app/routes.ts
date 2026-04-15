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
