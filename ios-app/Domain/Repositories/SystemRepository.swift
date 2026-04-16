import Foundation

protocol SystemRepository {
    func fetchHealth() async throws -> SystemHealth
}
