import Foundation

protocol APIClient {
    func request<T: Decodable>(_ endpoint: Endpoint, as type: T.Type) async throws -> T
    func requestVoid(_ endpoint: Endpoint) async throws
}

extension APIClient {
    func request<T: Decodable>(_ endpoint: Endpoint) async throws -> T {
        try await request(endpoint, as: T.self)
    }
}
