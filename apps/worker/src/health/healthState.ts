export type WorkerHealthState = {
  startedAt: number;
  lastHeartbeatAt?: number;
  pollingLoopActive: boolean;
  executionLoopActive: boolean;
  shuttingDown: boolean;
};

const state: WorkerHealthState = {
  startedAt: Date.now(),
  lastHeartbeatAt: undefined,
  pollingLoopActive: false,
  executionLoopActive: false,
  shuttingDown: false,
};

export function markPollingLoopActive(): void {
  state.pollingLoopActive = true;
}

export function markExecutionLoopActive(): void {
  state.executionLoopActive = true;
}

export function markHeartbeat(): void {
  state.lastHeartbeatAt = Date.now();
}

export function markShutdown(): void {
  state.shuttingDown = true;
}

export function getHealthState(): WorkerHealthState {
  return { ...state };
}
