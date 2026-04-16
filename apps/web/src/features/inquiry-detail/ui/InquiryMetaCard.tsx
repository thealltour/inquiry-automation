"use client";

import { type Inquiry } from "@/entities/inquiry/model/inquiry";
import {
  getInquiryStatusLabel,
  getInquiryStatusTone,
} from "@/entities/inquiry/model/inquiry-summary";
import { Badge } from "@/shared/ui/Badge";
import { DescriptionList } from "@/shared/ui/DescriptionList";
import { SectionCard } from "@/shared/ui/SectionCard";

function formatDate(value: Date | null) {
  return value ? value.toLocaleString("ko-KR") : "-";
}

export function InquiryMetaCard({ inquiry }: { inquiry: Inquiry }) {
  const items: Array<{ label: string; value: React.ReactNode }> = [
    { label: "상태", value: <Badge tone={getInquiryStatusTone(inquiry.status)}>{getInquiryStatusLabel(inquiry.status)}</Badge> },
    { label: "문의 ID", value: inquiry.id },
    ...(inquiry.externalInquiryId
      ? [{ label: "문의 번호", value: inquiry.externalInquiryId }]
      : []),
    ...(inquiry.customerName ? [{ label: "고객명", value: inquiry.customerName }] : []),
    ...(inquiry.siteType ? [{ label: "사이트", value: inquiry.siteType }] : []),
    ...(inquiry.channelName ? [{ label: "채널", value: inquiry.channelName }] : []),
    ...(inquiry.orderNumber ? [{ label: "주문번호", value: inquiry.orderNumber }] : []),
    ...(inquiry.assignedTo ? [{ label: "담당자", value: inquiry.assignedTo }] : []),
    { label: "수신 시각", value: formatDate(inquiry.receivedAt) },
    { label: "생성 시각", value: formatDate(inquiry.createdAt) },
    { label: "수정 시각", value: formatDate(inquiry.updatedAt) },
  ];

  return (
    <SectionCard title="메타 정보" description="운영자가 문의 식별과 현재 상태를 빠르게 확인하는 영역입니다.">
      <DescriptionList items={items} />
    </SectionCard>
  );
}
