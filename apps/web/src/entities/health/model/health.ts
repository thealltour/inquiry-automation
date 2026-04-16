export type HealthCheckStatus = "up" | "down" | "unknown";

export type Health = {
  ok: boolean;
  service: string;
  timestamp: Date | null;
  version: string;
  checks: {
    process: HealthCheckStatus;
    db: HealthCheckStatus;
  };
};
