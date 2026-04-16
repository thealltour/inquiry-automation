"use client";

import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/shared/api/fetcher";
import { queryKeys } from "@/shared/api/query-keys";
import type {
  DraftListResponseDto,
  InquiryDetailResponseDto,
  InquirySummaryDto,
  PaginatedResponseDto,
} from "@/entities/inquiry/api/inquiry.dto";
import {
  mapDraftListDtoToDomain,
  mapInquiryDetailDtoToDomain,
  mapInquirySummaryDtoToDomain,
} from "@/entities/inquiry/mapper/inquiry.mapper";

function getInquiryListItems(
  response: PaginatedResponseDto<InquirySummaryDto> | InquirySummaryDto[]
) {
  if (Array.isArray(response)) {
    return response;
  }

  return response.items ?? [];
}

export function useInquiriesQuery(runtimeBaseURL: string) {
  return useQuery({
    queryKey: queryKeys.inquiries.list(runtimeBaseURL),
    queryFn: async () => {
      const response = await apiGet<PaginatedResponseDto<InquirySummaryDto> | InquirySummaryDto[]>(
        "/inquiries"
      );
      return getInquiryListItems(response).map(mapInquirySummaryDtoToDomain);
    },
  });
}

export function useInquiryDetailQuery(runtimeBaseURL: string, id: string) {
  return useQuery({
    queryKey: queryKeys.inquiries.detail(runtimeBaseURL, id),
    queryFn: async () => {
      const response = await apiGet<InquiryDetailResponseDto>(`/inquiries/${id}`);
      return mapInquiryDetailDtoToDomain(response);
    },
    enabled: id.trim().length > 0,
  });
}

export function useInquiryDraftsQuery(runtimeBaseURL: string, id: string) {
  return useQuery({
    queryKey: queryKeys.inquiries.drafts(runtimeBaseURL, id),
    queryFn: async () => {
      const response = await apiGet<DraftListResponseDto>(`/inquiries/${id}/drafts`);
      return mapDraftListDtoToDomain(response).sort((left, right) => {
        const leftTime = (left.updatedAt ?? left.createdAt)?.getTime() ?? 0;
        const rightTime = (right.updatedAt ?? right.createdAt)?.getTime() ?? 0;
        return rightTime - leftTime;
      });
    },
    enabled: id.trim().length > 0,
  });
}
