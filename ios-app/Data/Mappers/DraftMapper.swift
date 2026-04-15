import Foundation

enum DraftMapper {
    static func map(_ dto: ReplyDraftItemDTO) -> ReplyDraft {
        ReplyDraft(
            id: dto.id,
            inquiryId: dto.inquiryId,
            siteType: dto.siteType,
            replyText: dto.replyText,
            createdBy: dto.createdBy,
            createdAt: ISODateParser.parse(dto.createdAt) ?? Date(),
            updatedAt: ISODateParser.parse(dto.updatedAt) ?? Date()
        )
    }

    static func map(_ dto: SaveReplyDraftResponseDTO) -> ReplyDraft {
        map(dto.draft)
    }

    static func map(_ dto: ListReplyDraftsResponseDTO) -> [ReplyDraft] {
        dto.items.map(map)
    }
}
