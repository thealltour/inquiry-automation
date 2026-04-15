import type { IncomingMessage, ServerResponse } from "node:http";

/** URL 매칭 결과(경로 파라미터). 빈 객체이면 파라미터 없음 */
export type RouteParams = Record<string, string>;

export interface RouteContext {
  pathname: string;
  searchParams: URLSearchParams;
  body: unknown;
  params: RouteParams;
}

export type RouteHandler = (
  req: IncomingMessage,
  res: ServerResponse,
  ctx: RouteContext
) => void | Promise<void>;

export interface RouteDef {
  method: string;
  match: (pathname: string) => RouteParams | null;
  handler: RouteHandler;
}
