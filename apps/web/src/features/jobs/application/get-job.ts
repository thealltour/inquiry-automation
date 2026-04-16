"use client";

import { useJobQuery as useJobEntityQuery } from "@/entities/job/queries/job.queries";
import { settingsSelectors, useSettingsStore } from "@/entities/settings/store/settings.store";
import { getRuntimeApiBaseUrl } from "@/shared/config/runtime";

export function useJobQuery(jobId: string) {
  const storedApiBaseURL = useSettingsStore(settingsSelectors.storedApiBaseURL);
  const runtimeBaseURL = storedApiBaseURL || getRuntimeApiBaseUrl();

  return useJobEntityQuery(runtimeBaseURL, jobId);
}
