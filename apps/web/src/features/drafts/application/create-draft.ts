"use client";

import { useCreateDraftMutation as useCreateDraftEntityMutation } from "@/entities/inquiry/mutations/inquiry.mutations";
import { settingsSelectors, useSettingsStore } from "@/entities/settings/store/settings.store";

export type CreateDraftInput = {
  replyText: string;
};

export function useCreateDraftMutation(inquiryId: string) {
  const operatorId = useSettingsStore(settingsSelectors.operatorId);
  const mutation = useCreateDraftEntityMutation(inquiryId);

  return {
    ...mutation,
    mutateAsync: (input: CreateDraftInput) =>
      mutation.mutateAsync({
        replyText: input.replyText,
        createdBy: operatorId.trim() || "web-operator",
      }),
  };
}
