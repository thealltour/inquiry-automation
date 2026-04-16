"use client";

import { useSendInquiryMutation as useSendInquiryEntityMutation } from "@/entities/inquiry/mutations/inquiry.mutations";
import { settingsSelectors, useSettingsStore } from "@/entities/settings/store/settings.store";

export type SendInquiryInput = {
  replyText: string;
};

export function useSendInquiryMutation(inquiryId: string) {
  const operatorId = useSettingsStore(settingsSelectors.operatorId);
  const mutation = useSendInquiryEntityMutation(inquiryId);

  return {
    ...mutation,
    mutateAsync: (input: SendInquiryInput) =>
      mutation.mutateAsync({
        replyText: input.replyText,
        requestedBy: operatorId.trim() || "web-operator",
      }),
  };
}
