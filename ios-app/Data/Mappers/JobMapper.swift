import Foundation

enum JobMapper {
    static func map(_ dto: ReplyJobItemDTO) -> ReplyJob {
        ReplyJob(
            id: dto.id,
            inquiryId: dto.inquiryId,
            siteType: dto.siteType,
            targetAgentId: dto.targetAgentId,
            replyText: dto.replyText,
            status: ReplyJobStatus(serverValue: dto.status),
            queuedAt: ISODateParser.parse(dto.queuedAt) ?? Date(),
            startedAt: ISODateParser.parse(dto.startedAt),
            finishedAt: ISODateParser.parse(dto.finishedAt),
            retryCount: dto.retryCount,
            errorMessage: dto.errorMessage,
            createdAt: ISODateParser.parse(dto.createdAt) ?? Date(),
            updatedAt: ISODateParser.parse(dto.updatedAt) ?? Date()
        )
    }

    static func map(_ dto: CreateReplyJobResponseDTO) -> ReplyJob {
        map(dto.job)
    }

    static func map(_ dto: GetReplyJobResponseDTO) -> ReplyJob {
        map(dto.job)
    }
}
