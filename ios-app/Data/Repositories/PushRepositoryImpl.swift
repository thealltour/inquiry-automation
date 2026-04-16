import Foundation

struct PushRepositoryImpl: PushRepository {
    let pushAPIService: PushAPIService

    func registerIOSDevice(token: String) async throws -> Bool {
        let request = RegisterPushDeviceRequestDTO(
            deviceToken: token,
            platform: "ios"
        )

        let dto = try await pushAPIService.registerDevice(request: request)
        return dto.ok
    }
}
