import Foundation

protocol PushRepository {
    func registerIOSDevice(token: String) async throws -> Bool
}
