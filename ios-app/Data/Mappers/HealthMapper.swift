import Foundation

enum HealthMapper {
    static func map(_ dto: HealthPayloadDTO) -> SystemHealth {
        SystemHealth(
            ok: dto.ok,
            service: dto.service,
            timestamp: ISODateParser.parse(dto.timestamp),
            version: dto.version,
            checks: .init(
                process: HealthCheckStatus(serverValue: dto.checks.process),
                db: HealthCheckStatus(serverValue: dto.checks.db)
            )
        )
    }
}
