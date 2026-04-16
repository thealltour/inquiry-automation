import Foundation

struct SaveDraftUseCase {
    let repository: DraftRepository

    func execute(
        inquiryId: String,
        replyText: String,
        createdBy: String
    ) async throws -> ReplyDraft {
        let trimmedReplyText = replyText.trimmingCharacters(in: .whitespacesAndNewlines)
        let trimmedCreatedBy = createdBy.trimmingCharacters(in: .whitespacesAndNewlines)

        // TODO: PR-5에서 operatorId 설정값과 연결
        guard !trimmedReplyText.isEmpty else {
            throw UseCaseValidationError.emptyReplyText
        }

        guard !trimmedCreatedBy.isEmpty else {
            throw UseCaseValidationError.emptyActor
        }

        return try await repository.saveDraft(
            inquiryId: inquiryId,
            replyText: trimmedReplyText,
            createdBy: trimmedCreatedBy
        )
    }
}
