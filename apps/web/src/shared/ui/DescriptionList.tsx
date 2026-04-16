export function DescriptionList({
  items,
}: {
  items: Array<{ label: string; value: React.ReactNode }>;
}) {
  return (
    <dl className="space-y-2">
      {items.map((item) => (
        <div key={item.label} className="flex items-start justify-between gap-3">
          <dt className="text-sm text-[var(--app-muted)]">{item.label}</dt>
          <dd className="max-w-[70%] break-words text-right text-sm text-[var(--app-text)]">
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
