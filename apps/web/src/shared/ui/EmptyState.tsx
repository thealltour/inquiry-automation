export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-4 shadow-sm">
      <div className="text-sm font-semibold text-[var(--app-text)]">{title}</div>
      <div className="mt-1 text-sm text-[var(--app-muted)]">{description}</div>
      {action ? <div className="mt-3">{action}</div> : null}
    </div>
  );
}
