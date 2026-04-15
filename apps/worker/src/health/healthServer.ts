import * as http from "node:http";
import { getHealthState } from "./healthState";

const HEARTBEAT_STALE_THRESHOLD_MS = 60_000;

type HealthStatus = "up" | "down";

type WorkerHealthPayload = {
  ok: boolean;
  service: "worker";
  timestamp: string;
  version: string;
  checks: {
    process: "up";
    pollingLoop: HealthStatus;
    executionLoop: HealthStatus;
    shutdown: "yes" | "no";
    heartbeat: HealthStatus;
  };
};

function resolveVersion(): string {
  return process.env.APP_VERSION ?? process.env.NODE_ENV ?? "dev";
}

function resolveHeartbeatStatus(lastHeartbeatAt?: number): HealthStatus {
  if (!lastHeartbeatAt) return "down";
  return Date.now() - lastHeartbeatAt > HEARTBEAT_STALE_THRESHOLD_MS ? "down" : "up";
}

function buildHealthPayload(): WorkerHealthPayload {
  const state = getHealthState();
  const heartbeat = resolveHeartbeatStatus(state.lastHeartbeatAt);
  const pollingLoop: HealthStatus = state.pollingLoopActive ? "up" : "down";
  const executionLoop: HealthStatus = state.executionLoopActive ? "up" : "down";

  return {
    ok: pollingLoop === "up" && executionLoop === "up" && heartbeat === "up",
    service: "worker",
    timestamp: new Date().toISOString(),
    version: resolveVersion(),
    checks: {
      process: "up",
      pollingLoop,
      executionLoop,
      shutdown: state.shuttingDown ? "yes" : "no",
      heartbeat,
    },
  };
}

export function startHealthServer(): void {
  const port = Number(process.env.WORKER_PORT) || 4001;

  const server = http.createServer((req, res) => {
    if (req.method === "GET" && req.url?.split("?")[0] === "/health") {
      const payload = buildHealthPayload();
      res.writeHead(payload.ok ? 200 : 500, {
        "Content-Type": "application/json; charset=utf-8",
      });
      res.end(JSON.stringify(payload));
      return;
    }

    res.writeHead(404, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify({ ok: false, message: "Not found" }));
  });

  server.listen(port, "0.0.0.0", () => {
    console.log(`[WORKER][HEALTH] listening on :${port}`);
  });
}
