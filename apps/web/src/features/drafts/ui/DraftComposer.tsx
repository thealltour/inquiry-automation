"use client";

import { useState } from "react";
import { Button } from "@/shared/ui/Button";
import { getUserFacingApiErrorMessage } from "@/shared/lib/ui-state";
import { SectionCard } from "@/shared/ui/SectionCard";
import { TextArea } from "@/shared/ui/TextArea";
import { useCreateDraftMutation } from "@/features/drafts/application/create-draft";

export function DraftComposer({
  inquiryId,
  onSaved,
}: {
  inquiryId: string;
  onSaved?: () => void;
}) {
  const { mutateAsync, isPending } = useCreateDraftMutation(inquiryId);
  const [value, setValue] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleSave = async () => {
    if (isPending) {
      return;
    }

    const normalizedValue = value.trim();

    if (normalizedValue.length === 0) {
      setErrorMessage("초안 내용을 입력해주세요.");
      setSuccessMessage(null);
      return;
    }

    try {
      await mutateAsync({ replyText: normalizedValue });
      setValue("");
      setErrorMessage(null);
      setSuccessMessage("초안이 저장되었습니다.");
      onSaved?.();
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? getUserFacingApiErrorMessage(error) : "초안 저장에 실패했습니다."
      );
      setSuccessMessage(null);
    }
  };

  return (
    <SectionCard
      title="새 초안 작성"
      description="간단한 textarea로 답변 초안을 저장합니다."
    >
      <div className="space-y-3">
        <TextArea
          value={value}
          onChange={(event) => {
            setValue(event.target.value);
            setErrorMessage(null);
            setSuccessMessage(null);
          }}
          placeholder="답변 초안을 입력하세요"
          rows={8}
          disabled={isPending}
        />

        {errorMessage ? <div className="text-sm text-red-600">{errorMessage}</div> : null}
        {successMessage ? <div className="text-sm text-green-700">{successMessage}</div> : null}

        <Button onClick={() => void handleSave()} disabled={isPending}>
          {isPending ? "저장 중..." : "초안 저장"}
        </Button>
      </div>
    </SectionCard>
  );
}
