import Foundation

struct DraftRepositoryImpl: DraftRepository {
    let draftAPIService: DraftAPIService

    func fetchDrafts(inquiryId: String) async throws -> [ReplyDraft] {
        let dto = try await draftAPIService.fetchDrafts(inquiryId: inquiryId)
        return dto.items.map(DraftMapper.map)
    }

    func saveDraft(
        inquiryId: String,
        replyText: String,
        createdBy: String
    ) async throws -> ReplyDraft {
        let request = SaveReplyDraftRequestDTO(
            replyText: replyText,
            createdBy: createdBy
        )

        let dto = try await draftAPIService.saveDraft(
            inquiryId: inquiryId,
            request: request
        )

        return DraftMapper.map(dto.draft)
    }
}
