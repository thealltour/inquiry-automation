"use client";

import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/shared/api/fetcher";
import { queryKeys } from "@/shared/api/query-keys";
import { getRuntimeApiBaseUrl } from "@/shared/config/runtime";
import type { JobResponseDto } from "@/entities/job/api/job.dto";
import { mapJobResponseDtoToDomain } from "@/entities/job/mapper/job.mapper";
import { isTerminalJobStatus } from "@/entities/job/model/job";

export function useJobQuery(runtimeBaseURL: string, jobId: string) {
  return useQuery({
    queryKey: queryKeys.jobs.detail(runtimeBaseURL || getRuntimeApiBaseUrl(), jobId),
    queryFn: async () => {
      const response = await apiGet<JobResponseDto>(`/jobs/${jobId}`);
      return mapJobResponseDtoToDomain(response);
    },
    enabled: jobId.trim().length > 0,
    staleTime: 0,
    retry: false,
    refetchOnReconnect: false,
    refetchIntervalInBackground: false,
    refetchInterval: (query) => {
      if (query.state.error) {
        return false;
      }

      const job = query.state.data;

      if (!job || isTerminalJobStatus(job.status)) {
        return false;
      }

      return 3000;
    },
  });
}
