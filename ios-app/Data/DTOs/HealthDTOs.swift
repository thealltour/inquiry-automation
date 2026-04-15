import Foundation

struct HealthPayloadDTO: Decodable {
    let ok: Bool
    let service: String
    let timestamp: String
    let version: String
    let checks: ChecksDTO

    struct ChecksDTO: Decodable {
        let process: String
        let db: String
    }
}
