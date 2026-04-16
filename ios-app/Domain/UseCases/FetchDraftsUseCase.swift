import Foundation

struct FetchDraftsUseCase {
    let repository: DraftRepository

    func execute(inquiryId: String) async throws -> [ReplyDraft] {
        try await repository.fetchDrafts(inquiryId: inquiryId)
    }
}
