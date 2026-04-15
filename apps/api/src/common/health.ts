import { query } from "../db/pg";

export type HealthCheckStatus = "up" | "down";

export type HealthPayload = {
  ok: boolean;
  service: "api";
  timestamp: string;
  version: string;
  checks: {
    process: HealthCheckStatus;
    db: HealthCheckStatus;
  };
};

export async function checkDbHealth(): Promise<HealthCheckStatus> {
  try {
    await query("select 1 as ok");
    return "up";
  } catch {
    return "down";
  }
}

export function buildHealthPayload(params: {
  db: HealthCheckStatus;
  version: string;
}): HealthPayload {
  return {
    ok: params.db === "up",
    service: "api",
    timestamp: new Date().toISOString(),
    version: params.version,
    checks: {
      process: "up",
      db: params.db,
    },
  };
}
