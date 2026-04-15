import Foundation

struct CreateReplyJobRequestDTO: Encodable {
    let replyText: String
    let requestedBy: String
}

struct ReplyJobItemDTO: Decodable {
    let id: String
    let inquiryId: String
    let siteType: String
    let targetAgentId: String
    let replyText: String
    let status: String
    let queuedAt: String
    let startedAt: String?
    let finishedAt: String?
    let retryCount: Int
    let errorMessage: String?
    let createdAt: String
    let updatedAt: String
}

struct CreateReplyJobResponseDTO: Decodable {
    let job: ReplyJobItemDTO
    let targetAgentId: String
}

struct GetReplyJobResponseDTO: Decodable {
    let job: ReplyJobItemDTO
}
