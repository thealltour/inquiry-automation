import Foundation

struct CheckSystemHealthUseCase {
    let repository: SystemRepository

    func execute() async throws -> SystemHealth {
        try await repository.fetchHealth()
    }
}
