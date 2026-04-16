"use client";

import { usePathname } from "next/navigation";

const titleByPath: Record<string, string> = {
  "/inquiries": "문의 목록",
  "/settings": "설정",
};

export function TopBar() {
  const pathname = usePathname();
  const pageTitle = pathname.startsWith("/inquiries/")
    ? pathname.endsWith("/drafts")
      ? "Drafts"
      : "문의 상세"
    : pathname.startsWith("/jobs/")
      ? "Job"
      : titleByPath[pathname] ?? "운영 도구";

  return (
    <header className="sticky top-0 z-20 border-b border-[var(--app-border)] bg-white/90 px-4 py-3 backdrop-blur">
      <div className="mx-auto flex w-full max-w-xl items-center justify-between">
        <div>
          <div className="text-xs text-[var(--app-muted)]">Inquiry Ops</div>
          <div className="text-base font-semibold">{pageTitle}</div>
        </div>
      </div>
    </header>
  );
}
