import type { ExecuteFlowOptions, FlowStep } from "./flowExecutor.js";

export type MyshopRunFlowMessage = {
  type: "MYSHOP_RUN_FLOW";
  flow: FlowStep[];
  options?: ExecuteFlowOptions;
};
