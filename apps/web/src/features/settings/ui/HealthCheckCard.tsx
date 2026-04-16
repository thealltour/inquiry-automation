"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useHealthQuery } from "@/features/settings/application/check-system-health";
import { settingsSelectors, useSettingsStore } from "@/features/settings/application/save-api-base-url";
import { queryKeys } from "@/shared/api/query-keys";
import { formatDateTime } from "@/shared/lib/date";
import {
  createRetryAction,
  getUserFacingApiErrorDetails,
  getUserFacingApiErrorMessage,
} from "@/shared/lib/ui-state";
import { Badge } from "@/shared/ui/Badge";
import { Button } from "@/shared/ui/Button";
import { DescriptionList } from "@/shared/ui/DescriptionList";
import { ErrorState } from "@/shared/ui/ErrorState";
import { Loading } from "@/shared/ui/Loading";
import { SectionCard } from "@/shared/ui/SectionCard";
import { getRuntimeApiBaseUrl } from "@/shared/config/runtime";

export function HealthCheckCard() {
  const queryClient = useQueryClient();
  const storedApiBaseURL = useSettingsStore(settingsSelectors.storedApiBaseURL);
  const runtimeBaseURL = storedApiBaseURL || getRuntimeApiBaseUrl();
  const { data, isLoading, isFetching, error, refetch } = useHealthQuery(runtimeBaseURL);

  const handleRefresh = async () => {
    await queryClient.invalidateQueries({ queryKey: queryKeys.health.all() });
    await refetch();
  };

  return (
    <SectionCard
      title="Health 상태 확인"
      description="현재 적용된 API Base URL 기준으로 `/health`를 호출합니다."
    >
      <div className="space-y-4">
        <div className="text-sm text-[var(--app-muted)] break-all">{runtimeBaseURL}</div>

        {isLoading ? <Loading label="API 연결 상태를 확인하는 중입니다..." /> : null}

        {!isLoading && error instanceof Error ? (
          <ErrorState
            title="API 연결 실패"
            message={getUserFacingApiErrorMessage(error)}
            details={
              getUserFacingApiErrorDetails(error) ??
              "설정한 API 주소를 다시 확인한 뒤 Health를 다시 실행해주세요."
            }
            action={createRetryAction({ onRetry: () => void handleRefresh(), label: "다시 확인" })}
          />
        ) : null}

        {!isLoading && data ? (
          <>
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-semibold text-[var(--app-text)]">
                  {data.ok ? "API 연결 정상" : "API 연결 실패"}
                </div>
                <div className="mt-1 text-sm text-[var(--app-muted)]">
                  먼저 URL 저장 후 Health를 확인해 연결 상태를 검증하세요.
                </div>
              </div>
              <Badge tone={data.ok ? "success" : "danger"}>
                {data.ok ? "healthy" : "unhealthy"}
              </Badge>
            </div>

            <DescriptionList
              items={[
                { label: "service", value: data.service },
                { label: "version", value: data.version },
                { label: "timestamp", value: formatDateTime(data.timestamp) },
                { label: "process", value: data.checks.process },
                { label: "db", value: data.checks.db },
              ]}
            />
          </>
        ) : null}

        <Button variant="secondary" onClick={() => void handleRefresh()} disabled={isFetching}>
          {isFetching ? "확인 중..." : "수동 새로고침"}
        </Button>
      </div>
    </SectionCard>
  );
}
