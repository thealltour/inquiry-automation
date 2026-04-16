"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiPost } from "@/shared/api/fetcher";
import { queryKeys } from "@/shared/api/query-keys";
import { getRuntimeApiBaseUrl } from "@/shared/config/runtime";
import type {
  CreateDraftRequestDto,
  CreateDraftResponseDto,
  SendInquiryRequestDto,
  SendInquiryResponseDto,
} from "@/entities/inquiry/api/inquiry.dto";
import {
  mapCreateDraftResponseDtoToDomain,
  mapJobDtoToDomain,
  mapSendInquiryResponseDtoToDomain,
} from "@/entities/inquiry/mapper/inquiry.mapper";

export function useCreateDraftMutation(inquiryId: string) {
  const queryClient = useQueryClient();
  const runtimeBaseURL = getRuntimeApiBaseUrl();

  return useMutation({
    mutationFn: async (payload: CreateDraftRequestDto) => {
      const response = await apiPost<CreateDraftRequestDto, CreateDraftResponseDto>(
        `/inquiries/${inquiryId}/drafts`,
        payload
      );
      return mapCreateDraftResponseDtoToDomain(response);
    },
    retry: false,
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: queryKeys.inquiries.all(),
      });
      await queryClient.invalidateQueries({
        queryKey: queryKeys.inquiries.detailAll(),
      });
      await queryClient.invalidateQueries({
        queryKey: queryKeys.inquiries.drafts(runtimeBaseURL, inquiryId),
      });
      await queryClient.invalidateQueries({
        queryKey: queryKeys.inquiries.detail(runtimeBaseURL, inquiryId),
      });
    },
  });
}

export function useSendInquiryMutation(inquiryId: string) {
  const queryClient = useQueryClient();
  const runtimeBaseURL = getRuntimeApiBaseUrl();

  return useMutation({
    mutationFn: async (payload: SendInquiryRequestDto) => {
      const response = await apiPost<SendInquiryRequestDto, SendInquiryResponseDto>(
        `/inquiries/${inquiryId}/send`,
        payload
      );
      return mapSendInquiryResponseDtoToDomain(response);
    },
    retry: false,
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: queryKeys.inquiries.all(),
      });
      await queryClient.invalidateQueries({
        queryKey: queryKeys.inquiries.detailAll(),
      });
      await queryClient.invalidateQueries({
        queryKey: queryKeys.inquiries.detail(runtimeBaseURL, inquiryId),
      });
      await queryClient.invalidateQueries({
        queryKey: queryKeys.inquiries.drafts(runtimeBaseURL, inquiryId),
      });
      await queryClient.invalidateQueries({
        queryKey: queryKeys.jobs.all(),
      });
    },
  });
}
