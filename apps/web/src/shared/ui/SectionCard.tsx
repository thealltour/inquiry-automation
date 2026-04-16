export function SectionCard({
  title,
  description,
  children,
}: {
  title?: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-4 shadow-sm">
      {title ? (
        <div className="mb-3">
          <div className="text-sm font-semibold text-[var(--app-text)]">{title}</div>
          {description ? (
            <div className="mt-1 text-sm text-[var(--app-muted)]">{description}</div>
          ) : null}
        </div>
      ) : null}
      {children}
    </section>
  );
}
