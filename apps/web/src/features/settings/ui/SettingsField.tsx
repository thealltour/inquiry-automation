import { Input } from "@/shared/ui/Input";

export function SettingsField({
  label,
  description,
  error,
  ...inputProps
}: {
  label: string;
  description?: string;
  error?: string | null;
} & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block space-y-2">
      <div>
        <div className="text-sm font-medium text-[var(--app-text)]">{label}</div>
        {description ? (
          <div className="mt-1 text-sm text-[var(--app-muted)]">{description}</div>
        ) : null}
      </div>
      <Input {...inputProps} />
      {error ? <div className="text-sm text-red-600">{error}</div> : null}
    </label>
  );
}
