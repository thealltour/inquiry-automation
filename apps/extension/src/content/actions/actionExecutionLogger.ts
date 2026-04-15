export function logActionExecution(params: {
  step: string;
  action?: string;
  pageRole?: string;
  message?: string;
  data?: unknown;
}): void {
  console.log(
    JSON.stringify({
      scope: "EXTENSION_ACTION",
      step: params.step,
      action: params.action,
      pageRole: params.pageRole,
      message: params.message,
      data: params.data,
      ts: new Date().toISOString(),
    })
  );
}
