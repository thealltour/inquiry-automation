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
