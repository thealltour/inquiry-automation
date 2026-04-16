"use client";

import Link from "next/link";
import { Button, getButtonClassName } from "@/shared/ui/Button";

export function InquiryHeader({
  inquiryId,
  onRefresh,
  isRefreshing,
}: {
  inquiryId: string;
  onRefresh: () => void;
  isRefreshing?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0 flex-1">
        <Link href="/inquiries" className={getButtonClassName({ variant: "ghost", className: "px-0" })}>
          목록으로
        </Link>
        <div className="mt-2 text-xl font-semibold text-[var(--app-text)]">문의 상세</div>
        <div className="mt-1 break-all text-sm text-[var(--app-muted)]">inquiryId: {inquiryId}</div>
      </div>
      <Button variant="secondary" onClick={onRefresh} disabled={isRefreshing}>
        {isRefreshing ? "새로고침 중..." : "새로고침"}
      </Button>
    </div>
  );
}
