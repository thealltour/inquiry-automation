"use client";

import { useMutation } from "@tanstack/react-query";
import { apiPost } from "@/shared/api/fetcher";
import type {
  RegisterPushDeviceRequestDto,
  RegisterPushDeviceResponseDto,
} from "@/entities/push-device/api/push-device.dto";

export function useRegisterDeviceMutation() {
  return useMutation({
    mutationFn: async (payload: RegisterPushDeviceRequestDto) => {
      const response = await apiPost<RegisterPushDeviceRequestDto, RegisterPushDeviceResponseDto>(
        "/push/devices",
        payload
      );
      return {
        ok: response.ok ?? true,
      };
    },
    retry: false,
  });
}
