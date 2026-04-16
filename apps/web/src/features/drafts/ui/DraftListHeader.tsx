"use client";

import Link from "next/link";
import { getButtonClassName } from "@/shared/ui/Button";

export function DraftListHeader({ inquiryId }: { inquiryId: string }) {
  return (
    <div className="space-y-2">
      <Link
        href={`/inquiries/${inquiryId}`}
        className={getButtonClassName({ variant: "ghost", className: "px-0" })}
      >
        문의 상세로
      </Link>
      <div>
        <div className="text-xl font-semibold text-[var(--app-text)]">Drafts</div>
        <div className="mt-1 break-all text-sm text-[var(--app-muted)]">
          inquiryId: {inquiryId}
        </div>
      </div>
    </div>
  );
}
