"use client";

import { useInquiryDraftsQuery as useInquiryDraftsEntityQuery } from "@/entities/inquiry/queries/inquiry.queries";
import { settingsSelectors, useSettingsStore } from "@/entities/settings/store/settings.store";
import { getRuntimeApiBaseUrl } from "@/shared/config/runtime";

export function useInquiryDraftsQuery(id: string) {
  const storedApiBaseURL = useSettingsStore(settingsSelectors.storedApiBaseURL);
  const runtimeBaseURL = storedApiBaseURL || getRuntimeApiBaseUrl();

  return useInquiryDraftsEntityQuery(runtimeBaseURL, id);
}
