import Foundation

enum InquiryMapper {
    static func map(_ dto: InquiryListItemDTO) -> Inquiry {
        Inquiry(
            id: dto.id,
            siteType: dto.siteType,
            externalInquiryId: dto.externalInquiryId,
            customerName: dto.customerName,
            subject: dto.subject,
            status: InquiryStatus(serverValue: dto.status),
            receivedAt: ISODateParser.parse(dto.receivedAt),
            createdAt: ISODateParser.parse(dto.createdAt) ?? Date(),
            updatedAt: ISODateParser.parse(dto.updatedAt) ?? Date()
        )
    }

    static func map(_ dto: ListInquiriesResponseDTO) -> [Inquiry] {
        dto.items.map(map)
    }

    static func map(_ dto: InquiryDetailBlockDTO) -> InquiryDetail.InquiryCore {
        InquiryDetail.InquiryCore(
            id: dto.id,
            siteType: dto.siteType,
            externalInquiryId: dto.externalInquiryId,
            customerName: dto.customerName,
            subject: dto.subject,
            content: dto.content,
            status: InquiryStatus(serverValue: dto.status),
            receivedAt: ISODateParser.parse(dto.receivedAt),
            detectedAt: ISODateParser.parse(dto.detectedAt),
            createdAt: ISODateParser.parse(dto.createdAt) ?? Date(),
            updatedAt: ISODateParser.parse(dto.updatedAt) ?? Date()
        )
    }

    static func map(_ dto: GetInquiryDetailResponseDTO) -> InquiryDetail {
        InquiryDetail(
            inquiry: map(dto.inquiry),
            latestDraft: dto.latestDraft.map(DraftMapper.map),
            latestJob: dto.latestJob.map(JobMapper.map)
        )
    }
}
