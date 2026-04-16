import { forwardRef } from "react";

type TextAreaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement>;

export const TextArea = forwardRef<HTMLTextAreaElement, TextAreaProps>(function TextArea(
  { className = "", ...props },
  ref
) {
  return (
    <textarea
      ref={ref}
      className={`min-h-32 w-full rounded-xl border border-[var(--app-border)] bg-white px-3 py-3 text-sm leading-6 text-[var(--app-text)] outline-none transition focus:border-[var(--app-accent)] focus:ring-2 focus:ring-blue-100 ${className}`}
      {...props}
    />
  );
});
