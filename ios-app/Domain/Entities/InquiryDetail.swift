import Foundation

struct InquiryDetail {
    let inquiry: InquiryCore
    let latestDraft: ReplyDraft?
    let latestJob: ReplyJob?

    struct InquiryCore {
        let id: String
        let siteType: String
        let externalInquiryId: String
        let customerName: String?
        let subject: String?
        let content: String?
        let status: InquiryStatus
        let receivedAt: Date?
        let detectedAt: Date?
        let createdAt: Date
        let updatedAt: Date
    }
}
