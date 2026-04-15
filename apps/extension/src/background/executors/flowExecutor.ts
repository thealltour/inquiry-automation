import {
  safeClick,
  sleep,
  typeInput,
  waitForAnySelector,
  waitForAnyText,
  waitForSelector,
  waitForText,
} from "../dom/domUtils.js";

export type FlowStep =
  | { type: "waitForSelector"; selector: string; timeoutMs?: number }
  | { type: "waitForAnySelector"; selectors: string[]; timeoutMs?: number }
  | { type: "optionalWaitForAnySelector"; selectors: string[]; timeoutMs?: number }
  | { type: "click"; selector: string }
  | { type: "clickAny"; selectors: string[]; timeoutMs?: number }
  | { type: "optionalClickAny"; selectors: string[]; timeoutMs?: number }
  | { type: "type"; selector: string; value: string }
  | { type: "assert"; selector: string; textIncludes: string; timeoutMs?: number }
  | { type: "waitForText"; text: string; timeoutMs?: number }
  | { type: "waitForAnyText"; texts: string[]; timeoutMs?: number }
  | { type: "optionalWaitForAnyText"; texts: string[]; timeoutMs?: number }
  | { type: "complete" };

export type FlowStepReport = {
  step: string;
  ok: boolean;
  skipped?: boolean;
  matchedSelector?: string;
  matchedText?: string;
};

export type FlowRunResult =
  | {
      success: true;
      message?: string;
      executedStepCount?: number;
      matchedSelector?: string;
      matchedText?: string;
      stepReports?: FlowStepReport[];
    }
  | { success: false; aborted: true; message?: string; errorCode?: string }
  | {
      success: false;
      message: string;
      failedStep?: string;
      errorCode?: string;
      executedStepCount?: number;
      matchedSelector?: string;
      matchedText?: string;
      stepReports?: FlowStepReport[];
    };

export interface ExecuteFlowOptions {
  /** waitForSelector / assert 기본 대기(ms) */
  defaultWaitMs?: number;
  /** 전체 flow 상한(ms) */
  flowTimeoutMs?: number;
  /** 각 step 재시도 횟수(최초 1회 + retry) */
  stepRetries?: number;
  /** step 재시도 사이 대기 */
  stepRetryDelayMs?: number;
  /** 이 시각(epoch ms) 이후에는 FlowAbortedError */
  abortDeadlineMs?: number;
}

const DEFAULT_WAIT_MS = 8000;
const DEFAULT_FLOW_TIMEOUT_MS = 30_000;
const DEFAULT_STEP_RETRIES = 3;
const DEFAULT_STEP_RETRY_DELAY_MS = 500;

function logFlow(line: string): void {
  console.log(`[EXT][FLOW] ${line}`);
}

function describeStep(step: FlowStep): string {
  switch (step.type) {
    case "waitForSelector":
      return `waitForSelector selector=${step.selector}`;
    case "waitForAnySelector":
      return `waitForAnySelector selectors=${step.selectors.length}`;
    case "optionalWaitForAnySelector":
      return `optionalWaitForAnySelector selectors=${step.selectors.length}`;
    case "click":
      return `click selector=${step.selector}`;
    case "clickAny":
      return `clickAny selectors=${step.selectors.length}`;
    case "optionalClickAny":
      return `optionalClickAny selectors=${step.selectors.length}`;
    case "type":
      return `type selector=${step.selector}`;
    case "assert":
      return `assert selector=${step.selector} text=${step.textIncludes}`;
    case "waitForText":
      return `waitForText text=${step.text.slice(0, 40)}`;
    case "waitForAnyText":
      return `waitForAnyText texts=${step.texts.length}`;
    case "optionalWaitForAnyText":
      return `optionalWaitForAnyText texts=${step.texts.length}`;
    case "complete":
      return "complete";
    default: {
      const _exhaustive: never = step;
      return JSON.stringify(_exhaustive);
    }
  }
}

function isOptionalStep(step: FlowStep): boolean {
  return (
    step.type === "optionalWaitForAnySelector" ||
    step.type === "optionalClickAny" ||
    step.type === "optionalWaitForAnyText" ||
    step.type === "complete"
  );
}

type StepMeta = { matchedSelector?: string; matchedText?: string; skipped?: boolean };

async function runStepOnce(doc: Document, step: FlowStep, defaultWaitMs: number): Promise<StepMeta> {
  switch (step.type) {
    case "waitForSelector": {
      const ms = step.timeoutMs ?? defaultWaitMs;
      logFlow(`step=${describeStep(step)}`);
      await waitForSelector(doc, step.selector, ms);
      logFlow(`step success ${step.selector}`);
      return {};
    }
    case "waitForAnySelector": {
      const ms = step.timeoutMs ?? defaultWaitMs;
      logFlow(`step=${describeStep(step)}`);
      const { selector } = await waitForAnySelector(doc, step.selectors, ms);
      logFlow(`step success matched=${selector}`);
      return { matchedSelector: selector };
    }
    case "optionalWaitForAnySelector": {
      const ms = step.timeoutMs ?? defaultWaitMs;
      logFlow(`step=${describeStep(step)}`);
      try {
        const { selector } = await waitForAnySelector(doc, step.selectors, ms);
        logFlow(`step success matched=${selector}`);
        return { matchedSelector: selector };
      } catch {
        logFlow("optionalWaitForAnySelector skipped");
        return { skipped: true };
      }
    }
    case "click": {
      logFlow(`step=${describeStep(step)}`);
      const el = doc.querySelector(step.selector);
      if (!el) throw new Error(`click failed: no element for selector "${step.selector}"`);
      safeClick(el);
      logFlow(`step success ${step.selector}`);
      return { matchedSelector: step.selector };
    }
    case "clickAny": {
      const ms = step.timeoutMs ?? defaultWaitMs;
      logFlow(`step=${describeStep(step)}`);
      const { element, selector } = await waitForAnySelector(doc, step.selectors, ms);
      safeClick(element);
      logFlow(`step success matched=${selector}`);
      return { matchedSelector: selector };
    }
    case "optionalClickAny": {
      if (!step.selectors.length) {
        logFlow("optionalClickAny skipped (empty selectors)");
        return { skipped: true };
      }
      const ms = step.timeoutMs ?? defaultWaitMs;
      logFlow(`step=${describeStep(step)}`);
      try {
        const { element, selector } = await waitForAnySelector(doc, step.selectors, ms);
        safeClick(element);
        logFlow(`step success matched=${selector}`);
        return { matchedSelector: selector };
      } catch {
        logFlow("optionalClickAny skipped");
        return { skipped: true };
      }
    }
    case "type": {
      logFlow(`step=${describeStep(step)}`);
      const el = doc.querySelector(step.selector);
      if (!el) throw new Error(`type failed: no element for selector "${step.selector}"`);
      typeInput(el, step.value);
      logFlow(`step success ${step.selector}`);
      return {};
    }
    case "assert": {
      const ms = step.timeoutMs ?? defaultWaitMs;
      logFlow(`step=${describeStep(step)}`);
      const el = await waitForSelector(doc, step.selector, ms);
      const text = (el.textContent ?? "").trim();
      if (!text.includes(step.textIncludes)) {
        throw new Error(
          `assert failed: selector "${step.selector}" text does not include "${step.textIncludes}" (got "${text.slice(0, 120)}…")`
        );
      }
      logFlow(`step success assert ${step.selector}`);
      return {};
    }
    case "waitForText": {
      const ms = step.timeoutMs ?? defaultWaitMs;
      logFlow(`step=${describeStep(step)}`);
      await waitForText(doc, step.text, ms);
      logFlow(`step success waitForText`);
      return {};
    }
    case "waitForAnyText": {
      const ms = step.timeoutMs ?? defaultWaitMs;
      logFlow(`step=${describeStep(step)}`);
      const { matched } = await waitForAnyText(doc, step.texts, ms);
      logFlow(`step success waitForAnyText matched=${matched}`);
      return { matchedText: matched };
    }
    case "optionalWaitForAnyText": {
      const ms = step.timeoutMs ?? defaultWaitMs;
      logFlow(`step=${describeStep(step)}`);
      try {
        const { matched } = await waitForAnyText(doc, step.texts, ms);
        logFlow(`step success optionalWaitForAnyText matched=${matched}`);
        return { matchedText: matched };
      } catch {
        logFlow("optionalWaitForAnyText skipped");
        return { skipped: true };
      }
    }
    case "complete": {
      logFlow("step=complete (noop)");
      return { skipped: true };
    }
    default: {
      const _exhaustive: never = step;
      throw new Error(`unknown step type: ${JSON.stringify(_exhaustive)}`);
    }
  }
}

async function runStepWithRetry(
  doc: Document,
  step: FlowStep,
  defaultWaitMs: number,
  stepRetries: number,
  stepRetryDelayMs: number
): Promise<StepMeta> {
  const retries = isOptionalStep(step) ? 1 : stepRetries;
  let lastErr: unknown;
  for (let i = 0; i < retries; i++) {
    try {
      return await runStepOnce(doc, step, defaultWaitMs);
    } catch (e) {
      lastErr = e;
      const msg = e instanceof Error ? e.message : String(e);
      logFlow(`step failed attempt=${i + 1}/${retries} reason=${msg}`);
      if (i === retries - 1) break;
      await sleep(stepRetryDelayMs);
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error(String(lastErr));
}

export async function executeFlow(
  doc: Document,
  flow: FlowStep[],
  options: ExecuteFlowOptions = {}
): Promise<FlowRunResult> {
  const defaultWaitMs = options.defaultWaitMs ?? DEFAULT_WAIT_MS;
  const flowTimeoutMs = options.flowTimeoutMs ?? DEFAULT_FLOW_TIMEOUT_MS;
  const stepRetries = options.stepRetries ?? DEFAULT_STEP_RETRIES;
  const stepRetryDelayMs = options.stepRetryDelayMs ?? DEFAULT_STEP_RETRY_DELAY_MS;

  const run = async (): Promise<FlowRunResult> => {
    let lastMatchedSelector: string | undefined;
    let lastMatchedText: string | undefined;
    let executedStepCount = 0;
    const stepReports: FlowStepReport[] = [];

    for (const step of flow) {
      if (options.abortDeadlineMs != null && Date.now() > options.abortDeadlineMs) {
        return {
          success: false,
          aborted: true,
          message: "flow aborted (deadline)",
          errorCode: "FLOW_EXECUTION_FAILED",
          executedStepCount,
          matchedSelector: lastMatchedSelector,
          matchedText: lastMatchedText,
          stepReports,
        };
      }
      try {
        const meta = await runStepWithRetry(
          doc,
          step,
          defaultWaitMs,
          stepRetries,
          stepRetryDelayMs
        );
        executedStepCount++;
        if (meta.matchedSelector) {
          lastMatchedSelector = meta.matchedSelector;
        }
        if (meta.matchedText) {
          lastMatchedText = meta.matchedText;
        }
        stepReports.push({
          step: describeStep(step),
          ok: true,
          skipped: meta.skipped,
          matchedSelector: meta.matchedSelector,
          matchedText: meta.matchedText,
        });
      } catch (e) {
        const message = e instanceof Error ? e.message : String(e);
        stepReports.push({
          step: describeStep(step),
          ok: false,
        });
        return {
          success: false,
          message,
          failedStep: describeStep(step),
          errorCode: "FLOW_EXECUTION_FAILED",
          executedStepCount,
          matchedSelector: lastMatchedSelector,
          matchedText: lastMatchedText,
          stepReports,
        };
      }
    }
    return {
      success: true,
      message: "flow completed",
      executedStepCount,
      matchedSelector: lastMatchedSelector,
      matchedText: lastMatchedText,
      stepReports,
    };
  };

  return await Promise.race([
    run(),
    sleep(flowTimeoutMs).then(
      (): FlowRunResult => ({
        success: false,
        message: `flow timeout (${flowTimeoutMs}ms)`,
        errorCode: "FLOW_EXECUTION_FAILED",
      })
    ),
  ]);
}
