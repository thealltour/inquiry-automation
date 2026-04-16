import Foundation

protocol HealthAPIService {
    func fetchHealth() async throws -> HealthPayloadDTO
}

struct DefaultHealthAPIService: HealthAPIService {
    let apiClient: APIClient

    func fetchHealth() async throws -> HealthPayloadDTO {
        try await apiClient.request(
            Endpoint.health,
            as: HealthPayloadDTO.self
        )
    }
}
