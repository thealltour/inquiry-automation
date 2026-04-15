export interface ApiErrorBody {
  ok?: false;
  error?: {
    code?: string;
    message?: string;
  };
}

export class ApiHttpError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly url: string,
    public readonly bodySnippet: string,
    public readonly apiCode?: string
  ) {
    super(message);
    this.name = "ApiHttpError";
  }
}

function parseJsonSafe(text: string): unknown {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

export async function fetchJson<T>(
  url: string,
  init: RequestInit & { method?: string } = {}
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      ...init,
      headers: {
        Accept: "application/json",
        ...(init.headers as Record<string, string>),
      },
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    throw new ApiHttpError(`Network error: ${msg}`, 0, url, "");
  }

  const text = await res.text();
  if (!res.ok) {
    const parsed = parseJsonSafe(text) as ApiErrorBody | null;
    const apiCode = parsed?.error?.code;
    const apiMessage = parsed?.error?.message;
    const snippet = text.length > 500 ? `${text.slice(0, 500)}…` : text;
    const message =
      apiMessage ??
      (apiCode ? `${apiCode} (${res.status})` : `HTTP ${res.status} ${res.statusText}`);
    throw new ApiHttpError(message, res.status, url, snippet, apiCode);
  }

  if (text.trim() === "") {
    return undefined as T;
  }

  try {
    return JSON.parse(text) as T;
  } catch {
    throw new ApiHttpError(
      `Invalid JSON in response body`,
      res.status,
      url,
      text.length > 200 ? `${text.slice(0, 200)}…` : text
    );
  }
}
