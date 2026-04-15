import type { AgentStatus } from "@customer-inquiry-automation/types";

/** POST /agents/register */
export interface RegisterAgentRequestDto {
  agentId: string;
  siteType: string;
  profileName?: string;
  extensionVersion?: string;
  appVersion?: string;
}

export interface AgentInfoDto {
  agentId: string;
  siteType: string;
  profileName: string | null;
  status: AgentStatus;
  extensionVersion: string | null;
  appVersion: string | null;
}

/** 폴링·pull 간격 힌트 (placeholder, 서버 정책으로 확정 예정) */
export interface PollingConfigPlaceholderDto {
  heartbeatIntervalMs: number;
  jobPullIntervalMs: number;
  jobPullLimit: number;
}

export interface RegisterAgentResponseDto {
  ok: true;
  agent: AgentInfoDto;
  polling: PollingConfigPlaceholderDto;
}

/** POST /agents/heartbeat */
export interface HeartbeatRequestDto {
  agentId: string;
  status: AgentStatus;
  lastSeenAt?: string;
}

export interface HeartbeatResponseDto {
  ok: true;
  serverTime: string;
}
