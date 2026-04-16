"use client";

import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/shared/api/fetcher";
import { queryKeys } from "@/shared/api/query-keys";
import type { HealthDto } from "@/entities/health/api/health.dto";
import { mapHealthDtoToDomain } from "@/entities/health/mapper/health.mapper";

export function useHealthQuery(runtimeBaseURL: string) {
  return useQuery({
    queryKey: queryKeys.health.detail(runtimeBaseURL),
    queryFn: async () => {
      const response = await apiGet<HealthDto>("/health");
      return mapHealthDtoToDomain(response);
    },
  });
}
