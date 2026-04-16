"use client";

import Link from "next/link";
import { ApiError } from "@/shared/api/errors";
import { Button, getButtonClassName } from "@/shared/ui/Button";
import { EmptyState } from "@/shared/ui/EmptyState";
import { ErrorState } from "@/shared/ui/ErrorState";
import { Loading } from "@/shared/ui/Loading";
import {
  createRetryAction,
  getUserFacingApiErrorDetails,
  getUserFacingApiErrorMessage,
} from "@/shared/lib/ui-state";
import { useJobQuery } from "@/features/jobs/application/get-job";
import { JobPollingControls } from "@/features/jobs/ui/JobPollingControls";
import { JobStatusCard } from "@/features/jobs/ui/JobStatusCard";
import { JobTimeline } from "@/features/jobs/ui/JobTimeline";

export function JobStatusPage({ jobId }: { jobId: string }) {
  const normalizedJobId = jobId.trim();
  const { data, isLoading, isFetching, error, refetch } = useJobQuery(normalizedJobId);
  const inquiryBackHref = data?.inquiryId ? `/inquiries/${data.inquiryId}` : "/inquiries";

  const backLink = (
    <Link href="/inquiries" className={getButtonClassName({ variant: "secondary" })}>
      문의 목록으로
    </Link>
  );

  if (normalizedJobId.length === 0) {
    return (
      <section className="mx-auto flex w-full max-w-xl flex-col gap-4 px-4 py-5">
        <EmptyState
          title="잘못된 job 경로입니다."
          description="job ID가 비어 있습니다."
          action={backLink}
        />
      </section>
    );
  }

  const isNotFound = error instanceof ApiError && error.status === 404;

  return (
    <section className="mx-auto flex w-full max-w-xl flex-col gap-4 px-4 py-5">
      <div className="space-y-2">
        <Link href="/inquiries" className={getButtonClassName({ variant: "ghost", className: "px-0" })}>
          문의 목록으로
        </Link>
        <div>
          <div className="text-xl font-semibold text-[var(--app-text)]">Job 상태</div>
          <div className="mt-1 break-all text-sm text-[var(--app-muted)]">jobId: {normalizedJobId}</div>
        </div>
      </div>

      {isLoading ? <Loading label="job 상태를 불러오는 중입니다..." /> : null}

      {!isLoading && isNotFound ? (
        <EmptyState
          title="job 정보를 찾을 수 없습니다."
          description="잘못된 job ID이거나 이미 제거된 상태일 수 있습니다."
          action={backLink}
        />
      ) : null}

      {!isLoading && !isNotFound && error instanceof Error ? (
        <ErrorState
          title="job 상태를 불러오지 못했습니다."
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
          title="job 정보를 찾을 수 없습니다."
          description="응답에 유효한 job 데이터가 없습니다."
          action={backLink}
        />
      ) : null}

      {!isLoading && !error && data ? (
        <>
          <JobStatusCard job={data} />
          <JobTimeline job={data} />
          <div className="flex flex-wrap gap-2">
            <Link
              href={inquiryBackHref}
              className={getButtonClassName({ variant: "secondary" })}
            >
              문의 상세로
            </Link>
            {backLink}
          </div>
          <JobPollingControls
            job={data}
            onRefresh={() => void refetch()}
            isRefreshing={isFetching}
          />
        </>
      ) : null}
    </section>
  );
}
