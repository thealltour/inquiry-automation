"use client";

import { isTerminalJobStatus, type Job } from "@/entities/job/model/job";
import { Button } from "@/shared/ui/Button";
import { SectionCard } from "@/shared/ui/SectionCard";

export function JobPollingControls({
  job,
  onRefresh,
  isRefreshing,
}: {
  job: Job;
  onRefresh: () => void;
  isRefreshing?: boolean;
}) {
  const isTerminal = isTerminalJobStatus(job.status);

  return (
    <SectionCard title="갱신 제어" description="자동 갱신 및 수동 새로고침 상태를 확인합니다.">
      <div className="space-y-3">
        <div className="text-sm text-[var(--app-muted)]">
          {isTerminal
            ? "완료 상태입니다. 자동 갱신이 중지되었습니다."
            : "진행 중이어서 3초마다 자동 갱신 중입니다."}
        </div>
        <Button variant="secondary" onClick={onRefresh} disabled={isRefreshing}>
          {isRefreshing ? "새로고침 중..." : "수동 새로고침"}
        </Button>
      </div>
    </SectionCard>
  );
}
