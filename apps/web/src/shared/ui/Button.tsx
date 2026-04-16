type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost";
};

export function getButtonClassName({
  variant = "primary",
  className = "",
}: {
  variant?: "primary" | "secondary" | "ghost";
  className?: string;
}) {
  const variantClass =
    variant === "primary"
      ? "bg-[var(--app-accent)] text-white"
      : variant === "secondary"
        ? "border border-[var(--app-border)] bg-white text-[var(--app-text)]"
        : "bg-transparent text-[var(--app-muted)]";

  return `inline-flex min-h-11 items-center justify-center rounded-xl px-4 py-2 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${variantClass} ${className}`;
}

export function Button({
  variant = "primary",
  className = "",
  disabled,
  ...props
}: ButtonProps) {
  return (
    <button
      className={getButtonClassName({ variant, className })}
      disabled={disabled}
      {...props}
    />
  );
}
