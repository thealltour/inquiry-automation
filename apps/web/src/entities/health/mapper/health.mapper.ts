import type { HealthDto } from "@/entities/health/api/health.dto";
import type { Health, HealthCheckStatus } from "@/entities/health/model/health";

function parseDate(value?: string | null) {
  if (!value) {
    return null;
  }

  const parsedDate = new Date(value);
  return Number.isNaN(parsedDate.getTime()) ? null : parsedDate;
}

function normalizeCheckStatus(value?: string): HealthCheckStatus {
  switch (value) {
    case "up":
    case "down":
      return value;
    default:
      return "unknown";
  }
}

export function mapHealthDtoToDomain(dto: HealthDto): Health {
  return {
    ok: dto.ok ?? false,
    service: dto.service ?? "unknown",
    timestamp: parseDate(dto.timestamp),
    version: dto.version ?? "unknown",
    checks: {
      process: normalizeCheckStatus(dto.checks?.process),
      db: normalizeCheckStatus(dto.checks?.db),
    },
  };
}
