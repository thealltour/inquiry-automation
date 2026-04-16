export type AppErrorKind =
  | "network"
  | "validation"
  | "not_found"
  | "server"
  | "parse"
  | "unknown";

export class ApiError extends Error {
  status: number;
  code: string;
  details?: unknown;

  constructor(params: {
    status: number;
    code: string;
    message: string;
    details?: unknown;
  }) {
    super(params.message);
    this.name = "ApiError";
    this.status = params.status;
    this.code = params.code;
    this.details = params.details;
  }
}

export class NetworkError extends Error {
  details?: unknown;

  constructor(message = "네트워크 연결에 실패했습니다.", details?: unknown) {
    super(message);
    this.name = "NetworkError";
    this.details = details;
  }
}

export class ParseError extends Error {
  details?: unknown;

  constructor(message = "응답 파싱에 실패했습니다.", details?: unknown) {
    super(message);
    this.name = "ParseError";
    this.details = details;
  }
}

export function getErrorKind(error: Error): AppErrorKind {
  if (error instanceof NetworkError) {
    return "network";
  }

  if (error instanceof ParseError) {
    return "parse";
  }

  if (error instanceof ApiError) {
    if (error.status === 404) {
      return "not_found";
    }

    if (error.status >= 400 && error.status < 500) {
      return "validation";
    }

    if (error.status >= 500) {
      return "server";
    }
  }

  return "unknown";
}

export function getErrorTechnicalDetails(error: Error) {
  if (error instanceof ApiError) {
    return `HTTP ${error.status} · ${error.code}`;
  }

  if (error instanceof NetworkError || error instanceof ParseError) {
    return error.name;
  }

  return undefined;
}
