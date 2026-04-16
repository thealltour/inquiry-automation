"use client";

import type { Draft } from "@/entities/inquiry/model/draft";
import { formatShortDateTime } from "@/shared/lib/date";
import { SectionCard } from "@/shared/ui/SectionCard";

export function DraftItem({ draft }: { draft: Draft }) {
  return (
    <SectionCard>
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="text-sm font-semibold text-[var(--app-text)]">
              최근 수정: {formatShortDateTime(draft.updatedAt ?? draft.createdAt)}
            </div>
            {draft.createdBy ? (
              <div className="mt-1 text-xs text-[var(--app-muted)]">작성자: {draft.createdBy}</div>
            ) : null}
          </div>
        </div>

        <div className="whitespace-pre-wrap break-words rounded-xl bg-slate-50 p-3 text-sm leading-6 text-[var(--app-text)]">
          {draft.replyText || "초안 내용이 비어 있습니다."}
        </div>
      </div>
    </SectionCard>
  );
}
