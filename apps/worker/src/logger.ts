export type LogTag =
  | "WORKER"
  | "WORKER][PULL"
  | "WORKER][START"
  | "WORKER][DONE"
  | "WORKER][FAIL"
  | "WORKER][PROC"
  | "WORKER][EXEC"
  | "WORKER][EXEC][ABORT"
  | "WORKER][RECOVERY";

export function log(tag: LogTag, message: string, extra?: unknown): void {
  const prefix = `[${tag}]`;
  if (extra !== undefined) {
    console.log(`${prefix} ${message}`, extra);
  } else {
    console.log(`${prefix} ${message}`);
  }
}
