import Foundation

struct CreateSendJobUseCase {
    let repository: JobRepository

    func execute(
        inquiryId: String,
        replyText: String,
        requestedBy: String
    ) async throws -> ReplyJob {
        let trimmedReplyText = replyText.trimmingCharacters(in: .whitespacesAndNewlines)
        let trimmedRequestedBy = requestedBy.trimmingCharacters(in: .whitespacesAndNewlines)

        // TODO: PR-5에서 operatorId 설정값과 연결
        guard !trimmedReplyText.isEmpty else {
            throw UseCaseValidationError.emptyReplyText
        }

        guard !trimmedRequestedBy.isEmpty else {
            throw UseCaseValidationError.emptyActor
        }

        return try await repository.createSendJob(
            inquiryId: inquiryId,
            replyText: trimmedReplyText,
            requestedBy: trimmedRequestedBy
        )
    }
}
