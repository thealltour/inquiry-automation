"use client";

import Link from "next/link";
import {
  getInquiryStatusLabel,
  getInquiryStatusTone,
  type InquirySummary,
} from "@/entities/inquiry/model/inquiry-summary";
import { formatShortDateTime } from "@/shared/lib/date";
import { Badge } from "@/shared/ui/Badge";

export function InquiryListItem({ inquiry }: { inquiry: InquirySummary }) {
  const displayDate = inquiry.receivedAt ?? inquiry.createdAt ?? inquiry.updatedAt;

  return (
    <Link
      href={`/inquiries/${inquiry.id}`}
      className="block rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-4 shadow-sm transition active:scale-[0.99]"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-semibold text-[var(--app-text)]">
            {inquiry.title}
          </div>
          <div className="mt-1 text-xs text-[var(--app-muted)]">
            생성/수신: {formatShortDateTime(displayDate)}
          </div>
        </div>
        <Badge tone={getInquiryStatusTone(inquiry.status)} className="shrink-0">
          {getInquiryStatusLabel(inquiry.status)}
        </Badge>
      </div>

      <div className="mt-3 space-y-2">
        {inquiry.summaryText ? (
          <p className="line-clamp-2 text-sm text-[var(--app-muted)]">{inquiry.summaryText}</p>
        ) : null}

        <div className="flex flex-wrap gap-2">
          <Badge tone="neutral">{inquiry.siteType || "site unknown"}</Badge>
          {inquiry.hasLatestDraft ? <Badge tone="warning">Draft 있음</Badge> : null}
          {inquiry.latestJobStatus ? <Badge tone="info">Job: {inquiry.latestJobStatus}</Badge> : null}
        </div>
      </div>
    </Link>
  );
}
