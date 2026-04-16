"use client";

import { useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  getDefaultSettingsValues,
  settingsSelectors,
  useSettingsStore,
} from "@/features/settings/application/save-api-base-url";
import { normalizeBaseURL } from "@/shared/config/env";
import { queryKeys } from "@/shared/api/query-keys";
import { Button } from "@/shared/ui/Button";
import { DescriptionList } from "@/shared/ui/DescriptionList";
import { SectionCard } from "@/shared/ui/SectionCard";
import { SettingsField } from "@/features/settings/ui/SettingsField";

function isValidHttpUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export function ApiBaseUrlCard() {
  const queryClient = useQueryClient();
  const storedApiBaseURL = useSettingsStore(settingsSelectors.storedApiBaseURL);
  const hasHydrated = useSettingsStore(settingsSelectors.hasHydrated);
  const setApiBaseURL = useSettingsStore((state) => state.setApiBaseURL);
  const resetApiBaseURL = useSettingsStore((state) => state.resetApiBaseURL);
  const defaultValues = useMemo(() => getDefaultSettingsValues(), []);

  const [value, setValue] = useState(storedApiBaseURL || defaultValues.apiBaseURL);
  const [error, setError] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);

  const effectiveApiBaseURL = storedApiBaseURL || defaultValues.apiBaseURL;

  useEffect(() => {
    if (!hasHydrated) {
      return;
    }

    setValue(storedApiBaseURL || defaultValues.apiBaseURL);
  }, [defaultValues.apiBaseURL, hasHydrated, storedApiBaseURL]);

  const clearRuntimeCaches = async () => {
    await queryClient.removeQueries({ queryKey: queryKeys.inquiries.all() });
    await queryClient.removeQueries({ queryKey: queryKeys.inquiries.detailAll() });
    await queryClient.removeQueries({ queryKey: queryKeys.jobs.all() });
    await queryClient.removeQueries({ queryKey: queryKeys.health.all() });
  };

  const handleSave = async () => {
    const normalizedValue = normalizeBaseURL(value);

    if (normalizedValue.length === 0) {
      resetApiBaseURL();
      setValue(defaultValues.apiBaseURL);
      setSavedMessage("입력값이 비어 있어 기본 URL로 되돌렸습니다.");
      setError(null);
      await clearRuntimeCaches();
      return;
    }

    if (!isValidHttpUrl(normalizedValue)) {
      setError("유효한 URL을 입력해주세요. 예시: http://100.xx.xx.xx:3001");
      setSavedMessage(null);
      return;
    }

    setApiBaseURL(normalizedValue);
    setValue(normalizedValue);
    setError(null);
    setSavedMessage("저장됨. 현재 URL이 이후 API 호출에 적용됩니다.");
    await clearRuntimeCaches();
  };

  const handleReset = async () => {
    resetApiBaseURL();
    setValue(defaultValues.apiBaseURL);
    setError(null);
    setSavedMessage("기본 URL로 되돌렸습니다.");
    await clearRuntimeCaches();
  };

  return (
    <SectionCard
      title="API Base URL 설정"
      description="저장한 URL이 이후 모든 API 호출의 우선 base URL로 사용됩니다."
    >
      <div className="space-y-4">
        <SettingsField
          label="API Base URL"
          description="예: http://100.xx.xx.xx:3001 또는 https://your-tailnet-host:3001"
          placeholder={defaultValues.apiBaseURL}
          value={value}
          onChange={(event) => {
            setValue(event.target.value);
            setError(null);
            setSavedMessage(null);
          }}
          error={error}
          inputMode="url"
          autoCapitalize="none"
          autoCorrect="off"
        />

        <DescriptionList
          items={[
            { label: "현재 저장값", value: storedApiBaseURL || "(없음)" },
            { label: "env 기본값", value: defaultValues.apiBaseURL },
            { label: "현재 적용 URL", value: effectiveApiBaseURL },
          ]}
        />

        {savedMessage ? <div className="text-sm text-green-700">{savedMessage}</div> : null}

        <div className="flex flex-wrap gap-2">
          <Button onClick={() => void handleSave()}>저장</Button>
          <Button variant="secondary" onClick={() => void handleReset()}>
            기본값으로 되돌리기
          </Button>
        </div>
      </div>
    </SectionCard>
  );
}
