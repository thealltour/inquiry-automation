import * as http from "node:http";
import { sendError } from "./src/common/errors";
import { buildHealthPayload, checkDbHealth } from "./src/common/health";
import { handleApiRequest } from "./src/app/routes";

/**
 * Runtime contract:
 * - BACKEND_PORT: API server port
 * - LOG_LEVEL: logging level
 * - WORKER_BASE_URL: worker internal URL (future Docker: http://worker:4001)
 */
const port = Number(process.env.BACKEND_PORT) || 3001;
const logLevel = process.env.LOG_LEVEL ?? "info";
const version = process.env.APP_VERSION ?? process.env.NODE_ENV ?? "dev";

function log(message: string) {
  console.log(`[api][${logLevel}] ${message}`);
}

const server = http.createServer(async (req, res) => {
  if (req.method === "GET" && req.url?.split("?")[0] === "/health") {
    const db = await checkDbHealth();
    const payload = buildHealthPayload({ db, version });

    if (db === "down") {
      log("health check failed: db unavailable");
    }

    res.writeHead(payload.ok ? 200 : 500, {
      "Content-Type": "application/json; charset=utf-8",
    });
    res.end(JSON.stringify(payload));
    return;
  }

  try {
    const handled = await handleApiRequest(req, res);
    if (!handled) {
      sendError(res, 404, "not_found", "The requested resource was not found");
    }
  } catch (e) {
    log(`unhandled error: ${String(e)}`);
    if (!res.headersSent) {
      sendError(res, 500, "internal_error", "An unexpected error occurred");
    }
  }
});

server.listen(port, "0.0.0.0", () => {
  log(`listening on ${port} (agents register/heartbeat + DB)`);
});
