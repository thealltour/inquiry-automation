"use client";

import { getRuntimeApiBaseUrl } from "@/shared/config/runtime";
import { formatDateTimeFromTimestamp } from "@/shared/lib/date";
import {
  createRetryAction,
  getUserFacingApiErrorDetails,
  getUserFacingApiErrorMessage,
} from "@/shared/lib/ui-state";
import { Button } from "@/shared/ui/Button";
import { EmptyState } from "@/shared/ui/EmptyState";
import { ErrorState } from "@/shared/ui/ErrorState";
import { Loading } from "@/shared/ui/Loading";
import { SectionCard } from "@/shared/ui/SectionCard";
import { useInquiriesQuery } from "@/features/inquiries/application/get-inquiries";
import { InquiryListItem } from "@/features/inquiries/ui/InquiryListItem";
import { settingsSelectors, useSettingsStore } from "@/entities/settings/store/settings.store";

export function InquiryListPage() {
  const storedApiBaseURL = useSettingsStore(settingsSelectors.storedApiBaseURL);
  const runtimeBaseURL = storedApiBaseURL || getRuntimeApiBaseUrl();
  const { data, isLoading, isFetching, error, refetch, dataUpdatedAt } = useInquiriesQuery(
    runtimeBaseURL
  );

  return (
    <div className="space-y-4">
      <SectionCard>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-sm font-semibold text-[var(--app-text)]">문의 목록</div>
            <div className="mt-1 break-all text-sm text-[var(--app-muted)]">
              현재 API: {runtimeBaseURL}
            </div>
            {dataUpdatedAt ? (
              <div className="mt-1 text-xs text-[var(--app-muted)]">
                마지막 갱신: {formatDateTimeFromTimestamp(dataUpdatedAt)}
              </div>
            ) : null}
          </div>
          <Button variant="secondary" onClick={() => void refetch()} disabled={isFetching}>
            {isFetching ? "새로고침 중..." : "새로고침"}
          </Button>
        </div>
      </SectionCard>

      {isLoading ? <Loading label="문의 목록을 불러오는 중입니다..." /> : null}

      {!isLoading && error instanceof Error ? (
        <ErrorState
          title="문의 목록을 불러오지 못했습니다."
          message={getUserFacingApiErrorMessage(error)}
          details={getUserFacingApiErrorDetails(error)}
          action={createRetryAction({ onRetry: () => void refetch() })}
        />
      ) : null}

      {!isLoading && !error && (!data || data.length === 0) ? (
        <EmptyState
          title="표시할 문의가 없습니다."
          description="현재 API 응답 기준으로 조회된 문의가 없습니다."
          action={
            <Button variant="secondary" onClick={() => void refetch()}>
              다시 조회
            </Button>
          }
        />
      ) : null}

      {!isLoading && !error && data && data.length > 0 ? (
        <div className="space-y-3">
          {data.map((item) => (
            <InquiryListItem key={item.id} inquiry={item} />
          ))}
        </div>
      ) : null}
    </div>
  );
}
