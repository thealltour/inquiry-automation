"use client";

import Link from "next/link";
import { ApiError } from "@/shared/api/errors";
import {
  createRetryAction,
  getUserFacingApiErrorDetails,
  getUserFacingApiErrorMessage,
} from "@/shared/lib/ui-state";
import { EmptyState } from "@/shared/ui/EmptyState";
import { ErrorState } from "@/shared/ui/ErrorState";
import { getButtonClassName } from "@/shared/ui/Button";
import { Loading } from "@/shared/ui/Loading";
import { useInquiryDetailQuery } from "@/features/inquiry-detail/application/get-inquiry-detail";
import { InquiryActionBar } from "@/features/inquiry-detail/ui/InquiryActionBar";
import { InquiryContentCard } from "@/features/inquiry-detail/ui/InquiryContentCard";
import { InquiryHeader } from "@/features/inquiry-detail/ui/InquiryHeader";
import { InquiryMetaCard } from "@/features/inquiry-detail/ui/InquiryMetaCard";
import { LatestDraftCard } from "@/features/inquiry-detail/ui/LatestDraftCard";
import { LatestJobCard } from "@/features/inquiry-detail/ui/LatestJobCard";

export function InquiryDetailPage({ inquiryId }: { inquiryId: string }) {
  const normalizedInquiryId = inquiryId.trim();
  const { data, isLoading, isFetching, error, refetch } = useInquiryDetailQuery(normalizedInquiryId);

  const backLink = (
    <Link href="/inquiries" className={getButtonClassName({ variant: "secondary" })}>
      목록으로 돌아가기
    </Link>
  );

  if (normalizedInquiryId.length === 0) {
    return (
      <section className="mx-auto flex w-full max-w-xl flex-col gap-4 px-4 py-5">
        <EmptyState
          title="잘못된 문의 경로입니다."
          description="문의 ID가 비어 있습니다. 목록에서 다시 선택해주세요."
          action={backLink}
        />
      </section>
    );
  }

  const isNotFound = error instanceof ApiError && error.status === 404;

  return (
    <section className="mx-auto flex w-full max-w-xl flex-col gap-4 px-4 py-5">
      <InquiryHeader
        inquiryId={normalizedInquiryId}
        onRefresh={() => void refetch()}
        isRefreshing={isFetching}
      />

      {isLoading ? <Loading label="문의 상세를 불러오는 중입니다..." /> : null}

      {!isLoading && isNotFound ? (
        <EmptyState
          title="문의 정보를 찾을 수 없습니다."
          description="삭제되었거나 잘못된 문의 ID일 수 있습니다."
          action={backLink}
        />
      ) : null}

      {!isLoading && !isNotFound && error instanceof Error ? (
        <ErrorState
          title="문의 상세를 불러오지 못했습니다."
          message={getUserFacingApiErrorMessage(error)}
          details={getUserFacingApiErrorDetails(error)}
          action={
            <div className="flex flex-wrap gap-2">
              {createRetryAction({ onRetry: () => void refetch() })}
              {backLink}
            </div>
          }
        />
      ) : null}

      {!isLoading && !error && data === null ? (
        <EmptyState
          title="문의 정보를 찾을 수 없습니다."
          description="상세 응답에 유효한 문의 정보가 없습니다."
          action={backLink}
        />
      ) : null}

      {!isLoading && !error && data ? (
        <>
          <InquiryMetaCard inquiry={data.inquiry} />
          <InquiryContentCard inquiry={data.inquiry} />
          <LatestDraftCard inquiryId={data.inquiry.id} draft={data.latestDraft} />
          <LatestJobCard job={data.latestJob} />
          <InquiryActionBar
            inquiryId={data.inquiry.id}
            latestJobId={data.latestJob?.id ?? null}
            latestDraftText={data.latestDraft?.replyText ?? null}
          />
        </>
      ) : null}
    </section>
  );
}
