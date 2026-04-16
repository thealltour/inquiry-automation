"use client";

import { useHealthQuery } from "@/entities/health/queries/health.queries";
import { Badge } from "@/shared/ui/Badge";
import { ErrorState } from "@/shared/ui/ErrorState";
import { Loading } from "@/shared/ui/Loading";
import { SectionCard } from "@/shared/ui/SectionCard";
import { useSettingsStore } from "@/entities/settings/store/settings.store";
import { getRuntimeApiBaseUrl } from "@/shared/config/runtime";

export function HealthPreview() {
  const apiBaseURL = useSettingsStore((state) => state.apiBaseURL);
  const runtimeBaseURL = apiBaseURL || getRuntimeApiBaseUrl();
  const { data, isLoading, error } = useHealthQuery(runtimeBaseURL);

  if (isLoading) {
    return <Loading label="헬스 체크를 확인하는 중입니다..." />;
  }

  if (error instanceof Error) {
    return <ErrorState message={error.message} />;
  }

  return (
    <div className="space-y-3">
      <SectionCard>
        <div className="text-sm text-[var(--app-muted)]">현재 API Base URL</div>
        <div className="mt-1 break-all text-sm font-medium text-[var(--app-text)]">
          {runtimeBaseURL}
        </div>
      </SectionCard>

      <SectionCard>
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-sm font-semibold text-[var(--app-text)]">
              {data?.service ?? "unknown"}
            </div>
            <div className="mt-1 text-sm text-[var(--app-muted)]">
              version: {data?.version ?? "unknown"}
            </div>
          </div>
          <Badge tone={data?.ok ? "success" : "danger"}>
            {data?.ok ? "healthy" : "unhealthy"}
          </Badge>
        </div>
      </SectionCard>
    </div>
  );
}
