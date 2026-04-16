"use client";

import Link from "next/link";
import type { Draft } from "@/entities/inquiry/model/draft";
import { formatShortDateTime } from "@/shared/lib/date";
import { getButtonClassName } from "@/shared/ui/Button";
import { SectionCard } from "@/shared/ui/SectionCard";

function getPreviewText(value: string) {
  const normalized = value.trim();
  if (normalized.length <= 140) {
    return normalized;
  }

  return `${normalized.slice(0, 140)}...`;
}

export function LatestDraftCard({
  inquiryId,
  draft,
}: {
  inquiryId: string;
  draft: Draft | null;
}) {
  return (
    <SectionCard title="최신 Draft" description="가장 최근 저장된 답변 초안을 확인합니다.">
      <div className="space-y-3">
        {draft ? (
          <>
            <div className="text-sm text-[var(--app-muted)]">
              최근 수정: {formatShortDateTime(draft.updatedAt ?? draft.createdAt)}
            </div>
            <div className="line-clamp-4 whitespace-pre-wrap break-words rounded-xl bg-slate-50 p-3 text-sm leading-6 text-[var(--app-text)]">
              {getPreviewText(draft.replyText)}
            </div>
          </>
        ) : (
          <div className="text-sm text-[var(--app-muted)]">아직 저장된 초안이 없습니다.</div>
        )}

        <Link
          href={`/inquiries/${inquiryId}/drafts`}
          className={getButtonClassName({ variant: "secondary" })}
        >
          Drafts 보기
        </Link>
      </div>
    </SectionCard>
  );
}
