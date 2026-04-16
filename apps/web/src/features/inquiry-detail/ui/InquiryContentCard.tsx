"use client";

import { type Inquiry } from "@/entities/inquiry/model/inquiry";
import { SectionCard } from "@/shared/ui/SectionCard";

export function InquiryContentCard({ inquiry }: { inquiry: Inquiry }) {
  return (
    <SectionCard title="문의 본문" description="문의 제목과 원문 내용을 확인합니다.">
      <div className="space-y-4">
        <div>
          <div className="text-xs font-medium uppercase tracking-wide text-[var(--app-muted)]">제목</div>
          <div className="mt-1 break-words text-sm font-semibold text-[var(--app-text)]">
            {inquiry.subject || inquiry.title}
          </div>
        </div>

        <div>
          <div className="text-xs font-medium uppercase tracking-wide text-[var(--app-muted)]">본문</div>
          <div className="mt-1 whitespace-pre-wrap break-words rounded-xl bg-slate-50 p-3 text-sm leading-6 text-[var(--app-text)]">
            {inquiry.content || "본문 정보가 없습니다."}
          </div>
        </div>
      </div>
    </SectionCard>
  );
}
