export type ApiErrorResponse = {
  ok?: boolean;
  error?: string;
  message?: string;
  details?: unknown;
};

export type JsonLike = Record<string, unknown> | unknown[] | null;
