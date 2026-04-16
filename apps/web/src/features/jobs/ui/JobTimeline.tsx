"use client";

import { type Job } from "@/entities/job/model/job";
import { SectionCard } from "@/shared/ui/SectionCard";

export function JobTimeline({ job }: { job: Job }) {
  const message =
    job.errorMessage || job.message || (job.status === "completed" ? "전송이 정상적으로 완료되었습니다." : null);

  return (
    <SectionCard title="처리 결과" description="job 결과 또는 에러 메시지를 확인합니다.">
      <div className="whitespace-pre-wrap break-words rounded-xl bg-slate-50 p-3 text-sm leading-6 text-[var(--app-text)]">
        {message || "표시할 추가 결과 정보가 없습니다."}
      </div>
    </SectionCard>
  );
}
