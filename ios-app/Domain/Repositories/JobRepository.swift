import Foundation

protocol JobRepository {
    func createSendJob(
        inquiryId: String,
        replyText: String,
        requestedBy: String
    ) async throws -> ReplyJob

    func fetchJob(id: String) async throws -> ReplyJob
}
