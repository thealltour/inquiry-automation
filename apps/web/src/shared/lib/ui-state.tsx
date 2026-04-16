import {
  ApiError,
  getErrorKind,
  getErrorTechnicalDetails,
  NetworkError,
  ParseError,
} from "@/shared/api/errors";
import { Button } from "@/shared/ui/Button";

export function getUserFacingApiErrorMessage(error: Error) {
  const kind = getErrorKind(error);

  if (kind === "network") {
    return "네트워크 연결을 확인해주세요.";
  }

  if (kind === "not_found") {
    return "요청한 데이터를 찾을 수 없습니다.";
  }

  if (kind === "validation") {
    return error instanceof ApiError && error.message
      ? error.message
      : "요청 내용을 다시 확인해주세요.";
  }

  if (kind === "parse") {
    return "서버 응답을 해석하지 못했습니다.";
  }

  if (kind === "server") {
    return "API 요청에 실패했습니다.";
  }

  return error.message || "요청 처리 중 문제가 발생했습니다.";
}

export function getUserFacingApiErrorDetails(error: Error) {
  if (error instanceof NetworkError) {
    return "설정한 API 주소를 다시 확인해주세요.";
  }

  if (error instanceof ParseError) {
    return getErrorTechnicalDetails(error);
  }

  if (error instanceof ApiError) {
    return getErrorTechnicalDetails(error);
  }

  return undefined;
}

export function createRetryAction({
  onRetry,
  label = "다시 시도",
  disabled,
}: {
  onRetry: () => void;
  label?: string;
  disabled?: boolean;
}) {
  return (
    <Button variant="secondary" onClick={onRetry} disabled={disabled}>
      {label}
    </Button>
  );
}
