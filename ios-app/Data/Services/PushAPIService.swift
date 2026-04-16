import Foundation

protocol PushAPIService {
    func registerDevice(request: RegisterPushDeviceRequestDTO) async throws -> OkDTO
}

struct DefaultPushAPIService: PushAPIService {
    let apiClient: APIClient

    func registerDevice(request: RegisterPushDeviceRequestDTO) async throws -> OkDTO {
        let body = try JSONCoding.encode(request)

        return try await apiClient.request(
            Endpoint.registerPushDevice(body: body),
            as: OkDTO.self
        )
    }
}
