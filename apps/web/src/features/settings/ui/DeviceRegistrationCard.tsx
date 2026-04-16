"use client";

import { useEffect, useState } from "react";
import { formatDateTime } from "@/shared/lib/date";
import { getUserFacingApiErrorMessage } from "@/shared/lib/ui-state";
import { Button } from "@/shared/ui/Button";
import { DescriptionList } from "@/shared/ui/DescriptionList";
import { SectionCard } from "@/shared/ui/SectionCard";
import { SettingsField } from "@/features/settings/ui/SettingsField";
import { useRegisterDeviceMutation } from "@/features/settings/application/register-device";
import { settingsSelectors, useSettingsStore } from "@/entities/settings/store/settings.store";
import {
  detectMobilePushPlatform,
  isStandaloneMode,
  supportsNotifications,
  supportsServiceWorker,
} from "@/shared/lib/pwa-runtime";

export function DeviceRegistrationCard() {
  const storedOperatorId = useSettingsStore(settingsSelectors.operatorId);
  const storedPushToken = useSettingsStore(settingsSelectors.pushToken);
  const lastRegisteredPushToken = useSettingsStore(settingsSelectors.lastRegisteredPushToken);
  const lastRegisteredAt = useSettingsStore(settingsSelectors.lastRegisteredAt);

  const { mutateAsync, isPending } = useRegisterDeviceMutation();

  const [operatorId, setOperatorId] = useState(storedOperatorId);
  const [pushToken, setPushToken] = useState(storedPushToken ?? "");
  const [isStandalone, setIsStandalone] = useState(false);
  const [hasNotificationApi, setHasNotificationApi] = useState(false);
  const [hasServiceWorkerApi, setHasServiceWorkerApi] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    setIsStandalone(isStandaloneMode());
    setHasNotificationApi(supportsNotifications());
    setHasServiceWorkerApi(supportsServiceWorker());
  }, []);

  const handleRegister = async () => {
    if (isPending) {
      return;
    }

    const normalizedOperatorId = operatorId.trim();
    const normalizedPushToken = pushToken.trim();

    if (normalizedOperatorId.length === 0) {
      setErrorMessage("operatorId를 입력해주세요.");
      setSuccessMessage(null);
      return;
    }

    if (normalizedPushToken.length === 0) {
      setErrorMessage("테스트용 push token을 입력해주세요.");
      setSuccessMessage(null);
      return;
    }

    try {
      setErrorMessage(null);
      await mutateAsync({
        operatorId: normalizedOperatorId,
        deviceToken: normalizedPushToken,
      });
      setSuccessMessage("디바이스 등록이 완료되었습니다.");
    } catch (error) {
      setSuccessMessage(null);
      setErrorMessage(
        error instanceof Error ? getUserFacingApiErrorMessage(error) : "디바이스 등록에 실패했습니다."
      );
    }
  };

  return (
    <SectionCard
      title="Device 등록"
      description="현재 단계에서는 테스트용 token을 직접 입력해 `POST /push/devices` 계약을 검증합니다."
    >
      <div className="space-y-4">
        <SettingsField
          label="operatorId"
          description="디바이스 등록 시 함께 저장할 운영자 식별값입니다."
          placeholder="operator-001"
          value={operatorId}
          onChange={(event) => {
            setOperatorId(event.target.value);
            setErrorMessage(null);
            setSuccessMessage(null);
          }}
        />

        <SettingsField
          label="테스트 Push Token"
          description="실제 브라우저 push subscription은 후속 PR 범위입니다. 현재는 테스트 token을 수동 입력합니다."
          placeholder="test-device-token"
          value={pushToken}
          onChange={(event) => {
            setPushToken(event.target.value);
            setErrorMessage(null);
            setSuccessMessage(null);
          }}
        />

        <DescriptionList
          items={[
            { label: "등록 platform", value: detectMobilePushPlatform() },
            { label: "standalone", value: isStandalone ? "yes" : "no" },
            { label: "Notification API", value: hasNotificationApi ? "available" : "not available" },
            { label: "Service Worker", value: hasServiceWorkerApi ? "available" : "not available" },
            { label: "마지막 등록 token", value: lastRegisteredPushToken || "(없음)" },
            {
              label: "마지막 등록 시각",
              value: lastRegisteredAt ? formatDateTime(new Date(lastRegisteredAt)) : "(없음)",
            },
          ]}
        />

        {successMessage ? <div className="text-sm text-green-700">{successMessage}</div> : null}
        {errorMessage ? <div className="text-sm text-red-600">{errorMessage}</div> : null}

        <Button onClick={() => void handleRegister()} disabled={isPending}>
          {isPending ? "등록 중..." : "디바이스 등록"}
        </Button>
      </div>
    </SectionCard>
  );
}
