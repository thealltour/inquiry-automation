"use client";

import { useInquiriesQuery } from "@/entities/inquiry/queries/inquiry.queries";
import { EmptyState } from "@/shared/ui/EmptyState";
import { ErrorState } from "@/shared/ui/ErrorState";
import { Loading } from "@/shared/ui/Loading";
import { SectionCard } from "@/shared/ui/SectionCard";
import { Badge } from "@/shared/ui/Badge";
import { getRuntimeApiBaseUrl } from "@/shared/config/runtime";
import {
  getInquiryStatusLabel,
  getInquiryStatusTone,
} from "@/entities/inquiry/model/inquiry-summary";

export function InquiriesPreview() {
  const runtimeBaseURL = getRuntimeApiBaseUrl();
  const { data, isLoading, error } = useInquiriesQuery(runtimeBaseURL);

  if (isLoading) {
    return <Loading label="문의 목록 API를 확인하는 중입니다..." />;
  }

  if (error instanceof Error) {
    return <ErrorState message={error.message} />;
  }

  if (!data || data.length === 0) {
    return (
      <EmptyState
        title="문의가 없습니다."
        description="현재 API 응답 기준으로 표시할 문의가 없습니다."
      />
    );
  }

  return (
    <div className="space-y-3">
      <SectionCard>
        <div className="text-sm text-[var(--app-muted)]">총 {data.length}건을 받아왔습니다.</div>
      </SectionCard>

      {data.slice(0, 5).map((item) => (
        <SectionCard key={item.id}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-sm font-semibold text-[var(--app-text)]">
                {item.title}
              </div>
              <div className="mt-1 text-sm text-[var(--app-muted)]">
                {item.summaryText ?? "요약 없음"}
              </div>
            </div>
            <Badge tone={getInquiryStatusTone(item.status)}>{getInquiryStatusLabel(item.status)}</Badge>
          </div>
        </SectionCard>
      ))}
    </div>
  );
}
