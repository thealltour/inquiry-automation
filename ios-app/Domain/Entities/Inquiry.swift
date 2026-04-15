import Foundation

enum InquiryStatus: String {
    case detected
    case notified
    case opened
    case draftSaved = "draft_saved"
    case queued
    case sending
    case sent
    case failed
    case pending
    case processing
    case completed
    case unknown

    init(serverValue: String) {
        self = InquiryStatus(rawValue: serverValue) ?? .unknown
    }
}

struct Inquiry {
    let id: String
    let siteType: String
    let externalInquiryId: String
    let customerName: String?
    let subject: String?
    let status: InquiryStatus
    let receivedAt: Date?
    let createdAt: Date
    let updatedAt: Date
}
