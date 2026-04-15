export function logExecution({
  executionId,
  attemptId,
  attemptNo,
  step,
  eventType,
  message,
  data,
  errorPolicy,
  errorCode,
}: {
  executionId: string;
  attemptId?: string;
  attemptNo?: number;
  step: string;
  eventType?: string;
  message?: string;
  data?: unknown;
  errorPolicy?: string;
  errorCode?: string;
}): void {
  console.log(
    JSON.stringify({
      scope: "WORKER_EXECUTION",
      executionId,
      attemptId,
      attemptNo,
      step,
      eventType,
      message,
      data,
      errorPolicy,
      errorCode,
      ts: new Date().toISOString(),
    })
  );
}
