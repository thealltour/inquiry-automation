import Foundation

struct InquiryListItemDTO: Decodable {
    let id: String
    let siteType: String
    let externalInquiryId: String
    let customerName: String?
    let subject: String?
    let status: String
    let receivedAt: String?
    let createdAt: String
    let updatedAt: String
}

typealias ListInquiriesResponseDTO = PaginatedResponseDTO<InquiryListItemDTO>

struct InquiryDetailBlockDTO: Decodable {
    let id: String
    let siteType: String
    let externalInquiryId: String
    let customerName: String?
    let subject: String?
    let content: String?
    let status: String
    let receivedAt: String?
    let detectedAt: String?
    let createdAt: String
    let updatedAt: String
}

struct GetInquiryDetailResponseDTO: Decodable {
    let inquiry: InquiryDetailBlockDTO
    let latestDraft: ReplyDraftItemDTO?
    let latestJob: ReplyJobItemDTO?
}
