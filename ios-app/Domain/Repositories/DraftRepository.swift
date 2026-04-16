import Foundation

protocol DraftRepository {
    func fetchDrafts(inquiryId: String) async throws -> [ReplyDraft]
    func saveDraft(
        inquiryId: String,
        replyText: String,
        createdBy: String
    ) async throws -> ReplyDraft
}
