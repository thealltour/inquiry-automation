import Foundation

protocol JobAPIService {
    func createSendJob(
        inquiryId: String,
        request: CreateReplyJobRequestDTO
    ) async throws -> CreateReplyJobResponseDTO

    func fetchJob(id: String) async throws -> GetReplyJobResponseDTO
}

struct DefaultJobAPIService: JobAPIService {
    let apiClient: APIClient

    func createSendJob(
        inquiryId: String,
        request: CreateReplyJobRequestDTO
    ) async throws -> CreateReplyJobResponseDTO {
        let body = try JSONCoding.encode(request)

        return try await apiClient.request(
            Endpoint.sendInquiry(id: inquiryId, body: body),
            as: CreateReplyJobResponseDTO.self
        )
    }

    func fetchJob(id: String) async throws -> GetReplyJobResponseDTO {
        try await apiClient.request(
            Endpoint.job(id: id),
            as: GetReplyJobResponseDTO.self
        )
    }
}
