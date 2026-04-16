"use client";

import Link from "next/link";
import { Button, getButtonClassName } from "@/shared/ui/Button";
import { EmptyState } from "@/shared/ui/EmptyState";
import { ErrorState } from "@/shared/ui/ErrorState";
import { Loading } from "@/shared/ui/Loading";
import {
  createRetryAction,
  getUserFacingApiErrorDetails,
  getUserFacingApiErrorMessage,
} from "@/shared/lib/ui-state";
import { useInquiryDraftsQuery } from "@/features/drafts/application/get-drafts";
import { DraftComposer } from "@/features/drafts/ui/DraftComposer";
import { DraftItem } from "@/features/drafts/ui/DraftItem";
import { DraftListHeader } from "@/features/drafts/ui/DraftListHeader";

export function DraftListPage({ inquiryId }: { inquiryId: string }) {
  const normalizedInquiryId = inquiryId.trim();
  const { data, isLoading, error, refetch } = useInquiryDraftsQuery(normalizedInquiryId);

  return (
    <section className="mx-auto flex w-full max-w-xl flex-col gap-4 px-4 py-5">
      <DraftListHeader inquiryId={normalizedInquiryId} />
      <DraftComposer inquiryId={normalizedInquiryId} onSaved={() => void refetch()} />
      <Link
        href={`/inquiries/${normalizedInquiryId}`}
        className={getButtonClassName({ variant: "secondary" })}
      >
        상세로 돌아가 전송하기
      </Link>

      {isLoading ? <Loading label="초안 목록을 불러오는 중입니다..." /> : null}

      {!isLoading && error instanceof Error ? (
        <ErrorState
          title="초안 목록을 불러오지 못했습니다."
          message={getUserFacingApiErrorMessage(error)}
          details={getUserFacingApiErrorDetails(error)}
          action={createRetryAction({ onRetry: () => void refetch() })}
        />
      ) : null}

      {!isLoading && !error && (!data || data.length === 0) ? (
        <EmptyState
          title="저장된 초안이 없습니다."
          description="위 작성 영역에서 첫 초안을 바로 저장할 수 있습니다."
        />
      ) : null}

      {!isLoading && !error && data && data.length > 0 ? (
        <div className="space-y-3">
          {data.map((draft) => (
            <DraftItem key={draft.id} draft={draft} />
          ))}
        </div>
      ) : null}
    </section>
  );
}
