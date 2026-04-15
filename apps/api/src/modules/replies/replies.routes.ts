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
