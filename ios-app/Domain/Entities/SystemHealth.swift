import Foundation

enum HealthCheckStatus: String {
    case up
    case down
    case unknown

    init(serverValue: String) {
        self = HealthCheckStatus(rawValue: serverValue) ?? .unknown
    }
}

struct SystemHealth {
    let ok: Bool
    let service: String
    let timestamp: Date?
    let version: String
    let checks: Checks

    struct Checks {
        let process: HealthCheckStatus
        let db: HealthCheckStatus
    }
}
