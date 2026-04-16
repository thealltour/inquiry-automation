export function Page({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mx-auto flex w-full max-w-xl flex-col gap-4 px-4 py-5">
      <div className="space-y-1">
        <h1 className="text-xl font-semibold text-[var(--app-text)]">{title}</h1>
        {description ? (
          <p className="text-sm text-[var(--app-muted)]">{description}</p>
        ) : null}
      </div>
      {children}
    </section>
  );
}
