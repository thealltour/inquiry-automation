"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useSendInquiryMutation } from "@/features/inquiry-detail/application/send-inquiry";
import { getUserFacingApiErrorMessage } from "@/shared/lib/ui-state";
import { Button, getButtonClassName } from "@/shared/ui/Button";
import { SectionCard } from "@/shared/ui/SectionCard";

export function InquiryActionBar({
  inquiryId,
  latestJobId,
  latestDraftText,
}: {
  inquiryId: string;
  latestJobId?: string | null;
  latestDraftText?: string | null;
}) {
  const router = useRouter();
  const { mutateAsync, isPending } = useSendInquiryMutation(inquiryId);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSend = async () => {
    if (isPending) {
      return;
    }

    const normalizedDraftText = latestDraftText?.trim() ?? "";

    if (normalizedDraftText.length === 0) {
      setErrorMessage("전송할 초안이 없습니다. 먼저 Draft를 저장해주세요.");
      return;
    }

    try {
      setErrorMessage(null);
      const result = await mutateAsync({
        replyText: normalizedDraftText,
      });

      if (!result.jobId) {
        setErrorMessage("전송 job ID를 확인하지 못했습니다.");
        return;
      }

      router.push(`/jobs/${result.jobId}`);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? getUserFacingApiErrorMessage(error) : "전송 요청에 실패했습니다."
      );
    }
  };

  return (
    <SectionCard title="다음 액션" description="초안 확인, 전송 준비, job 상태 확인으로 이어집니다.">
      <div className="flex flex-col gap-2">
        <Link
          href={`/inquiries/${inquiryId}/drafts`}
          className={getButtonClassName({ variant: "secondary" })}
        >
          Drafts 보기
        </Link>

        <Button onClick={() => void handleSend()} disabled={isPending}>
          {isPending ? "전송 요청 중..." : "전송하기"}
        </Button>

        {latestJobId ? (
          <Link
            href={`/jobs/${latestJobId}`}
            className={getButtonClassName({ variant: "secondary" })}
          >
            Job 보기
          </Link>
        ) : null}

        {errorMessage ? <div className="text-sm text-red-600">{errorMessage}</div> : null}

        <div className="text-xs text-[var(--app-muted)]">
          전송 요청 후에는 새 job이 생성되며, job 상태 화면으로 바로 이동합니다.
        </div>
      </div>
    </SectionCard>
  );
}
