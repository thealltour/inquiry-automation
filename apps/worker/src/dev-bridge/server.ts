/**
 * 로컬 Bridge Dev Stub — `POST /execute` 만 제공 (JSON).
 * 실행: 루트 `pnpm bridge:stub` (apps/worker 의 `bridge:stub` 스크립트)
 */
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { URL } from "node:url";
import type { BridgeExecuteRequest, BridgeExecuteResponse, BridgeStatus } from "../bridges/bridgeTypes";

const PORT = Number.parseInt(process.env.BRIDGE_PORT ?? "3010", 10);
const MODE = (process.env.BRIDGE_MODE ?? "success").toLowerCase();
const DELAY_MS = Number.parseInt(process.env.BRIDGE_DELAY_MS ?? "0", 10);
const SUCCESS_RATE = Math.min(
  1,
  Math.max(0, Number.parseFloat(process.env.BRIDGE_SUCCESS_RATE ?? "0.8"))
);

function bridgeLog(line: string): void {
  console.log(`[BRIDGE] ${line}`);
}

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on("data", (c) => chunks.push(Buffer.isBuffer(c) ? c : Buffer.from(c)));
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

function responseForStatus(status: BridgeStatus): BridgeExecuteResponse {
  if (status === "success") {
    return { ok: true, status: "success", message: "Executed successfully" };
  }
  if (status === "fail") {
    return { ok: true, status: "fail", message: "Simulated failure" };
  }
  return { ok: true, status: "aborted", message: "Simulated abort" };
}

async function handleExecute(
  req: IncomingMessage,
  res: ServerResponse,
  bodyText: string
): Promise<void> {
  let parsed: unknown;
  try {
    parsed = bodyText.trim() === "" ? null : JSON.parse(bodyText);
  } catch {
    res.statusCode = 400;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ ok: false, message: "Invalid JSON body" }));
    return;
  }

  const reqObj = parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : null;
  const jobId =
    reqObj && typeof (reqObj as BridgeExecuteRequest).jobId === "string"
      ? (reqObj as BridgeExecuteRequest).jobId
      : "(unknown)";
  const traceId =
    reqObj && typeof (reqObj as BridgeExecuteRequest).traceId === "string"
      ? (reqObj as BridgeExecuteRequest).traceId
      : "(none)";

  const url = new URL(req.url ?? "/", `http://127.0.0.1`);
  const queryMode = url.searchParams.get("mode")?.toLowerCase();
  let effectiveMode = MODE;
  if (queryMode === "success" || queryMode === "fail" || queryMode === "aborted" || queryMode === "random") {
    effectiveMode = queryMode;
  }

  bridgeLog(`request jobId=${jobId} traceId=${traceId} mode=${effectiveMode}`);

  if (DELAY_MS > 0) {
    await sleep(DELAY_MS);
  }

  let status: BridgeStatus;
  if (effectiveMode === "fail") status = "fail";
  else if (effectiveMode === "aborted") status = "aborted";
  else if (effectiveMode === "random") {
    status = Math.random() < SUCCESS_RATE ? "success" : "fail";
  } else {
    status = "success";
  }

  const out = responseForStatus(status);
  const msg = out.ok ? (out.message ?? "") : (out.message ?? "");
  bridgeLog(`response status=${out.ok ? out.status : "error"} message=${msg}`);

  res.statusCode = 200;
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify(out));
}

const server = createServer(async (req, res) => {
  try {
    const url = req.url ?? "/";
    if (req.method === "GET" && (url === "/" || url.startsWith("/health"))) {
      res.statusCode = 200;
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify({ ok: true, service: "bridge-dev-stub", port: PORT }));
      return;
    }

    if (req.method === "POST" && url.split("?")[0] === "/execute") {
      const bodyText = await readBody(req);
      await handleExecute(req, res, bodyText);
      return;
    }

    res.statusCode = 404;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ ok: false, message: "Not found" }));
  } catch (e) {
    bridgeLog(`error ${e instanceof Error ? e.message : String(e)}`);
    res.statusCode = 500;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ ok: false, message: "Internal bridge error" }));
  }
});

server.listen(PORT, "0.0.0.0", () => {
  bridgeLog(`listening on 0.0.0.0:${PORT} POST /execute (mode=${MODE} delayMs=${DELAY_MS} randomRate=${SUCCESS_RATE})`);
});
