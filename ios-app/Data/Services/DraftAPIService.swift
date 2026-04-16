import Foundation

protocol DraftAPIService {
    func fetchDrafts(inquiryId: String) async throws -> ListReplyDraftsResponseDTO
    func saveDraft(
        inquiryId: String,
        request: SaveReplyDraftRequestDTO
    ) async throws -> SaveReplyDraftResponseDTO
}

struct DefaultDraftAPIService: DraftAPIService {
    let apiClient: APIClient

    func fetchDrafts(inquiryId: String) async throws -> ListReplyDraftsResponseDTO {
        try await apiClient.request(
            Endpoint.inquiryDrafts(id: inquiryId),
            as: ListReplyDraftsResponseDTO.self
        )
    }

    func saveDraft(
        inquiryId: String,
        request: SaveReplyDraftRequestDTO
    ) async throws -> SaveReplyDraftResponseDTO {
        let body = try JSONCoding.encode(request)

        return try await apiClient.request(
            Endpoint.createDraft(id: inquiryId, body: body),
            as: SaveReplyDraftResponseDTO.self
        )
    }
}
