"use client";

import { useInquiryDetailQuery as useInquiryDetailEntityQuery } from "@/entities/inquiry/queries/inquiry.queries";
import { settingsSelectors, useSettingsStore } from "@/entities/settings/store/settings.store";
import { getRuntimeApiBaseUrl } from "@/shared/config/runtime";

export function useInquiryDetailQuery(id: string) {
  const storedApiBaseURL = useSettingsStore(settingsSelectors.storedApiBaseURL);
  const runtimeBaseURL = storedApiBaseURL || getRuntimeApiBaseUrl();

  return useInquiryDetailEntityQuery(runtimeBaseURL, id);
}
