import type { WorkerConfig } from "../types";

export type SimulatedOutcome = "success" | "fail";

/**
 * `resultMode`: `success` / `fail` 고정, `random` 일 때만 `successRate` (0~1) 적용.
 */
export function decideJobResult(config: WorkerConfig): SimulatedOutcome {
  if (config.resultMode === "success") return "success";
  if (config.resultMode === "fail") return "fail";
  return Math.random() < config.successRate ? "success" : "fail";
}
