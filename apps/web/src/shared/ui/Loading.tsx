export function Loading({ label = "불러오는 중입니다..." }: { label?: string }) {
  return (
    <div className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-4 text-sm text-[var(--app-muted)] shadow-sm">
      {label}
    </div>
  );
}
