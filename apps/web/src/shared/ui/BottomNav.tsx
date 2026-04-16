"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  { href: "/inquiries", label: "문의" },
  { href: "/settings", label: "설정" },
];

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      className="sticky bottom-0 z-20 border-t border-[var(--app-border)] bg-white/95 backdrop-blur"
      style={{ paddingBottom: "var(--safe-bottom)" }}
    >
      <div className="mx-auto grid w-full max-w-xl grid-cols-2 px-2 py-2">
        {items.map((item) => {
          const isActive = pathname === item.href;

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`rounded-xl px-4 py-3 text-center text-sm font-medium ${
                isActive
                  ? "bg-[var(--app-accent)] text-white"
                  : "text-[var(--app-muted)]"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
