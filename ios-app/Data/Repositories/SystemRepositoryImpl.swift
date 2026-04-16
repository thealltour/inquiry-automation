import Foundation

struct SystemRepositoryImpl: SystemRepository {
    let healthAPIService: HealthAPIService

    func fetchHealth() async throws -> SystemHealth {
        let dto = try await healthAPIService.fetchHealth()
        return HealthMapper.map(dto)
    }
}
