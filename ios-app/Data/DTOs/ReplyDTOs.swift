import Foundation

struct SaveReplyDraftRequestDTO: Encodable {
    let replyText: String
    let createdBy: String
}

struct ReplyDraftItemDTO: Decodable {
    let id: String
    let inquiryId: String
    let siteType: String
    let replyText: String
    let createdBy: String?
    let createdAt: String
    let updatedAt: String
}

struct SaveReplyDraftResponseDTO: Decodable {
    let draft: ReplyDraftItemDTO
}

struct ListReplyDraftsResponseDTO: Decodable {
    let items: [ReplyDraftItemDTO]
}
