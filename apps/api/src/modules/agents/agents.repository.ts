import { query } from "../../db/pg";

export interface BrowserAgentRow {
  id: string;
  agent_id: string;
  site_type: string;
  profile_name: string | null;
  status: string;
  last_seen_at: Date | null;
  extension_version: string | null;
  app_version: string | null;
  created_at: Date;
  updated_at: Date;
}

export interface RegisterAgentInput {
  agentId: string;
  siteType: string;
  profileName: string | null;
  extensionVersion: string | null;
  appVersion: string | null;
}

export interface HeartbeatInput {
  agentId: string;
  status: string;
  lastSeenAt: Date | null;
}

export async function siteTypeExists(siteType: string): Promise<boolean> {
  const result = await query<{ exists: boolean }>(
    `SELECT EXISTS (SELECT 1 FROM sites WHERE site_type = $1) AS exists`,
    [siteType]
  );
  return result.rows[0]?.exists === true;
}

export async function findByAgentId(agentId: string): Promise<BrowserAgentRow | null> {
  const result = await query<BrowserAgentRow>(
    `SELECT id, agent_id, site_type, profile_name, status, last_seen_at,
            extension_version, app_version, created_at, updated_at
       FROM browser_agents
      WHERE agent_id = $1
      LIMIT 1`,
    [agentId]
  );
  return result.rows[0] ?? null;
}

/**
 * `agent_id` 기준 upsert. `sites` 에 `site_type` 이 있어야 FK 성공.
 */
export async function registerAgent(input: RegisterAgentInput): Promise<BrowserAgentRow> {
  const result = await query<BrowserAgentRow>(
    `INSERT INTO browser_agents (
        agent_id, site_type, profile_name, status, last_seen_at,
        extension_version, app_version, created_at, updated_at
      ) VALUES (
        $1, $2, $3, $4, now(),
        $5, $6, now(), now()
      )
      ON CONFLICT (agent_id) DO UPDATE SET
        site_type = EXCLUDED.site_type,
        profile_name = EXCLUDED.profile_name,
        status = EXCLUDED.status,
        last_seen_at = now(),
        extension_version = EXCLUDED.extension_version,
        app_version = EXCLUDED.app_version,
        updated_at = now()
      RETURNING id, agent_id, site_type, profile_name, status, last_seen_at,
                extension_version, app_version, created_at, updated_at`,
    [
      input.agentId,
      input.siteType,
      input.profileName,
      "online",
      input.extensionVersion,
      input.appVersion,
    ]
  );
  const row = result.rows[0];
  if (!row) {
    throw new Error("registerAgent: empty RETURNING");
  }
  return row;
}

export async function updateHeartbeat(input: HeartbeatInput): Promise<BrowserAgentRow | null> {
  const result = await query<BrowserAgentRow>(
    `UPDATE browser_agents
        SET status = $2,
            last_seen_at = COALESCE($3::timestamptz, now()),
            updated_at = now()
      WHERE agent_id = $1
      RETURNING id, agent_id, site_type, profile_name, status, last_seen_at,
                extension_version, app_version, created_at, updated_at`,
    [input.agentId, input.status, input.lastSeenAt]
  );
  return result.rows[0] ?? null;
}
