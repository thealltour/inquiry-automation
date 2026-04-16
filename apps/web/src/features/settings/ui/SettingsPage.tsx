"use client";

import { settingsSelectors, useSettingsStore } from "@/features/settings/application/save-api-base-url";
import { ApiBaseUrlCard } from "@/features/settings/ui/ApiBaseUrlCard";
import { DeviceRegistrationCard } from "@/features/settings/ui/DeviceRegistrationCard";
import { HealthCheckCard } from "@/features/settings/ui/HealthCheckCard";
import { InstallGuideCard } from "@/features/settings/ui/InstallGuideCard";
import { Loading } from "@/shared/ui/Loading";
import { SectionCard } from "@/shared/ui/SectionCard";

export function SettingsPage() {
  const hasHydrated = useSettingsStore(settingsSelectors.hasHydrated);

  if (!hasHydrated) {
    return <Loading label="설정 정보를 불러오는 중입니다..." />;
  }

  return (
    <div className="space-y-4">
      <SectionCard
        title="운영 시작 순서"
        description="내부 테스트 시 아래 순서대로 확인하면 URL 혼선과 연결 문제를 빠르게 줄일 수 있습니다."
      >
        <ol className="list-decimal space-y-1 pl-5 text-sm text-[var(--app-muted)]">
          <li>API Base URL 저장</li>
          <li>Health 상태 확인</li>
          <li>문의 목록과 상세 확인</li>
          <li>초안 저장 후 전송</li>
          <li>Job polling 확인</li>
          <li>필요 시 홈 화면에 추가</li>
        </ol>
      </SectionCard>
      <ApiBaseUrlCard />
      <HealthCheckCard />
      <DeviceRegistrationCard />
      <InstallGuideCard />
    </div>
  );
}
