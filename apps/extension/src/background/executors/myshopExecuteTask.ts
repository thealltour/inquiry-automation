import type { BridgeStatus } from "../ws/messageTypes.js";
import type { ExecuteFlowOptions, FlowRunResult, FlowStep } from "./flowExecutor.js";
import { buildMyshopFlow, type MyshopFlowProfile } from "./myshopFlow.js";
import type { MyshopRunFlowMessage } from "./tabFlowMessages.js";

type RunFlowResponse =
  | { ok: true; result: FlowRunResult }
  | { ok: false; error: string };

const MYSHOP_URL_PATTERNS = [
  "*://*.naver.com/*",
  "*://sell.smartstore.naver.com/*",
  "*://smartstore.naver.com/*",
  "*://127.0.0.1/*",
  "*://localhost/*",
];

async function pickMyshopTab(): Promise<chrome.tabs.Tab | undefined> {
  for (const pattern of MYSHOP_URL_PATTERNS) {
    const tabs = await chrome.tabs.query({ url: pattern });
    if (tabs[0]?.id != null) return tabs[0];
  }
  const active = await chrome.tabs.query({ active: true, currentWindow: true });
  const t = active[0];
  if (t?.id != null && /naver\.com|smartstore|127\.0\.0\.1|localhost/i.test(t.url ?? "")) {
    return t;
  }
  return undefined;
}

async function ensureFlowScript(tabId: number): Promise<void> {
  await chrome.scripting.executeScript({
    target: { tabId },
    files: ["dist/content/myshopContent.js"],
  });
}

async function runFlowInTab(
  tabId: number,
  flow: FlowStep[],
  options: ExecuteFlowOptions
): Promise<FlowRunResult> {
  await ensureFlowScript(tabId);
  const msg: MyshopRunFlowMessage = { type: "MYSHOP_RUN_FLOW", flow, options };
  const raw = await chrome.tabs.sendMessage(tabId, msg);

  const res = raw as RunFlowResponse;
  if (!res || typeof res !== "object") {
    return { success: false, message: "Invalid response from content script" };
  }
  if (!("ok" in res)) {
    return { success: false, message: "Malformed content script response" };
  }
  if (!res.ok) {
    return { success: false, message: res.error ?? "Content script error" };
  }
  return res.result;
}

function mapFlowResultToBridge(r: FlowRunResult): { status: BridgeStatus; message?: string } {
  if (r.success) {
    return { status: "success", message: r.message ?? "myshop flow ok" };
  }
  if ("aborted" in r && r.aborted) {
    return { status: "aborted", message: r.message ?? "aborted" };
  }
  const failed = "failedStep" in r ? r.failedStep : undefined;
  const msg = [r.message, failed ? `(at ${failed})` : ""].filter(Boolean).join(" ");
  return { status: "fail", message: msg || "myshop flow failed" };
}

/**
 * myshop 자동화 — 탭 문서에서 selector flow 실행.
 * 테스트: `payload['x-test-outcome']` = success | fail | aborted (mock)
 * `payload.flowProfile` = `demo` | `naver` (기본 naver)
 */
export async function runMyshopExecuteTask(
  payload?: Record<string, unknown>
): Promise<{ status: BridgeStatus; message?: string }> {
  const rawOutcome = payload?.["x-test-outcome"];
  if (rawOutcome === "fail" || rawOutcome === "aborted" || rawOutcome === "success") {
    await new Promise<void>((r) => setTimeout(r, 200));
    if (rawOutcome === "fail") {
      return { status: "fail", message: "Simulated extension failure" };
    }
    if (rawOutcome === "aborted") {
      return { status: "aborted", message: "Simulated extension abort" };
    }
    return { status: "success", message: "Simulated extension success" };
  }

  if (payload?.shouldAbort === true) {
    return { status: "aborted", message: "aborted before execution (shouldAbort)" };
  }

  const profile: MyshopFlowProfile =
    payload?.flowProfile === "demo" || payload?.demo === true ? "demo" : "naver";

  if (profile === "naver") {
    const loginId = String(payload?.loginId ?? payload?.id ?? "").trim();
    const loginPassword = String(payload?.loginPassword ?? payload?.password ?? "").trim();
    if (!loginId || !loginPassword) {
      return {
        status: "fail",
        message:
          "naver flow requires payload.loginId (or id) and loginPassword (or password); use flowProfile=demo for selector demo without secrets",
      };
    }
  }

  const tab = await pickMyshopTab();
  if (!tab?.id) {
    return {
      status: "fail",
      message:
        "No target tab: open Naver/Smartstore seller or a local test page (127.0.0.1) in a browser tab",
    };
  }

  const flow = buildMyshopFlow(payload, profile);

  const options: ExecuteFlowOptions = {
    defaultWaitMs:
      typeof payload?.flowDefaultWaitMs === "number" ? payload.flowDefaultWaitMs : undefined,
    flowTimeoutMs:
      typeof payload?.flowTimeoutMs === "number" ? payload.flowTimeoutMs : 30_000,
    stepRetries: typeof payload?.flowStepRetries === "number" ? payload.flowStepRetries : 3,
    stepRetryDelayMs:
      typeof payload?.flowStepRetryDelayMs === "number" ? payload.flowStepRetryDelayMs : 500,
    abortDeadlineMs:
      typeof payload?.flowAbortDeadlineMs === "number" ? payload.flowAbortDeadlineMs : undefined,
  };

  try {
    const result = await runFlowInTab(tab.id, flow, options);
    return mapFlowResultToBridge(result);
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    return { status: "fail", message: `myshop execute: ${message}` };
  }
}
