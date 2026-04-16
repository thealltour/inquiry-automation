"use client";

import { useRegisterDeviceMutation as useRegisterDeviceEntityMutation } from "@/entities/push-device/mutations/push-device.mutations";
import { detectMobilePushPlatform } from "@/shared/lib/pwa-runtime";
import { useSettingsStore } from "@/entities/settings/store/settings.store";

export type RegisterDeviceInput = {
  deviceToken: string;
};

export function useRegisterDeviceMutation() {
  const mutation = useRegisterDeviceEntityMutation();
  const setOperatorId = useSettingsStore((state) => state.setOperatorId);
  const setPushToken = useSettingsStore((state) => state.setPushToken);
  const setLastRegisteredPushToken = useSettingsStore((state) => state.setLastRegisteredPushToken);
  const setLastRegisteredAt = useSettingsStore((state) => state.setLastRegisteredAt);

  return {
    ...mutation,
    mutateAsync: async (input: RegisterDeviceInput & { operatorId: string }) => {
      const normalizedToken = input.deviceToken.trim();
      const normalizedOperatorId = input.operatorId.trim();

      const result = await mutation.mutateAsync({
        deviceToken: normalizedToken,
        platform: detectMobilePushPlatform(),
      });

      setOperatorId(normalizedOperatorId);
      setPushToken(normalizedToken);
      setLastRegisteredPushToken(normalizedToken);
      setLastRegisteredAt(new Date().toISOString());

      return result;
    },
  };
}
