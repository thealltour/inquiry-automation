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
