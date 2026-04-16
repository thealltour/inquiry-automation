export function ErrorState({
  title = "문제가 발생했습니다.",
  message,
  action,
  details,
}: {
  title?: string;
  message: string;
  action?: React.ReactNode;
  details?: string;
}) {
  return (
    <div className="rounded-2xl border border-red-200 bg-red-50 p-4 shadow-sm">
      <div className="text-sm font-semibold text-red-700">{title}</div>
      <div className="mt-1 text-sm text-red-600">{message}</div>
      {details ? <div className="mt-2 text-xs text-red-500">{details}</div> : null}
      {action ? <div className="mt-3">{action}</div> : null}
    </div>
  );
}
