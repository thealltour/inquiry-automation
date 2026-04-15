import type { SiteType } from "./site";

/** `browser_agents.status` — DB는 varchar, 앱/API에서 동일 문자열 사용 */
export type AgentStatus = "online" | "offline" | "busy" | "error";

/** Chrome 프로필·익스텐션 에이전트 (`browser_agents`) */
export interface BrowserAgent {
  id: string;
  /** 라우팅·큐 타깃에 사용하는 외부 식별자 */
  agent_id: string;
  site_type: SiteType;
  profile_name: string | null;
  status: AgentStatus;
  last_seen_at: string | null;
  extension_version: string | null;
  app_version: string | null;
  created_at: string;
  updated_at: string;
}
