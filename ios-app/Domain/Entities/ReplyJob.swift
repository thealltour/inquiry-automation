import Foundation

enum ReplyJobStatus: String {
    case queued
    case running
    case sending
    case succeeded
    case success
    case completed
    case failed
    case cancelled
    case unknown

    init(serverValue: String) {
        self = ReplyJobStatus(rawValue: serverValue) ?? .unknown
    }
}

struct ReplyJob {
    let id: String
    let inquiryId: String
    let siteType: String
    let targetAgentId: String
    let replyText: String
    let status: ReplyJobStatus
    let queuedAt: Date
    let startedAt: Date?
    let finishedAt: Date?
    let retryCount: Int
    let errorMessage: String?
    let createdAt: Date
    let updatedAt: Date
}
