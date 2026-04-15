/**
 * provider/extension HTTP JSON 본문 (계약 전 raw).
 * 신규 구현은 `success`·`data`·`message`·`errorCode`·`shouldStop` 중심으로 맞추고,
 * `result`/`payload`/`error` 는 normalizer 가 흡수만 한다.
 */
export type ProviderRawResponse = {
  success?: boolean;
  shouldStop?: boolean;
  message?: string;
  error?: string;
  errorCode?: string;
  data?: unknown;
  result?: unknown;
  payload?: unknown;
  meta?: Record<string, unknown>;
  [key: string]: unknown;
};

/** `normalizeProviderResponse` 결과 — transport 성공 후 비즈니스 계약 해석 */
export type NormalizedProviderResponse =
  | {
      ok: true;
      success: true;
      shouldStop: false;
      message?: string;
      errorCode?: string;
      data?: unknown;
      raw: ProviderRawResponse;
    }
  | {
      ok: true;
      success: false;
      shouldStop: boolean;
      message: string;
      errorCode: string;
      data?: unknown;
      raw: ProviderRawResponse;
    }
  | {
      ok: false;
      message: string;
      errorCode: string;
      raw?: unknown;
    };
