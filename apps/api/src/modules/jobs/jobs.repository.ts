import type { PoolClient } from "pg";
import { getPool, query } from "../../db/pg";
import type { ReplyJobRow } from "../inquiries/inquiries.repository";

export interface InquiryForSendRow {
  id: string;
  site_type: string;
}

export interface CreateReplyJobInput {
  inquiryId: string;
  siteType: string;
  targetAgentId: string;
  replyText: string;
}

export async function findInquiryForSend(
  client: PoolClient,
  inquiryId: string
): Promise<InquiryForSendRow | null> {
  const result = await client.query<InquiryForSendRow>(
    `SELECT id, site_type
       FROM inquiries
      WHERE id = $1::uuid
      FOR UPDATE`,
    [inquiryId]
  );
  return result.rows[0] ?? null;
}

/**
 * 동일 `site_type` 에서 `online` + `last_seen_at` 이 있는 에이전트 중
 * 가장 최근 heartbeat 순으로 1명.
 */
export async function selectTargetAgentBySiteType(
  client: PoolClient,
  siteType: string
): Promise<string | null> {
  const result = await client.query<{ agent_id: string }>(
    `SELECT agent_id
       FROM browser_agents
      WHERE site_type = $1
        AND status = 'online'
        AND last_seen_at IS NOT NULL
      ORDER BY last_seen_at DESC, updated_at DESC, created_at DESC
      LIMIT 1`,
    [siteType]
  );
  return result.rows[0]?.agent_id ?? null;
}

export async function createReplyJob(
  client: PoolClient,
  input: CreateReplyJobInput
): Promise<ReplyJobRow> {
  const result = await client.query<ReplyJobRow>(
    `INSERT INTO reply_jobs (
        inquiry_id, site_type, target_agent_id, reply_text, status,
        queued_at, retry_count, created_at, updated_at
      ) VALUES (
        $1::uuid, $2, $3, $4, 'queued',
        now(), 0, now(), now()
      )
      RETURNING id, inquiry_id, site_type, target_agent_id, reply_text, status,
                queued_at, started_at, finished_at, retry_count, error_message,
                created_at, updated_at`,
    [input.inquiryId, input.siteType, input.targetAgentId, input.replyText]
  );
  const row = result.rows[0];
  if (!row) {
    throw new Error("createReplyJob: empty RETURNING");
  }
  return row;
}

export async function markInquiryQueued(client: PoolClient, inquiryId: string): Promise<void> {
  await client.query(
    `UPDATE inquiries
        SET status = 'queued', updated_at = now()
      WHERE id = $1::uuid`,
    [inquiryId]
  );
}

export type SendJobTransactionResult =
  | { outcome: "not_found" }
  | { outcome: "no_agent" }
  | { outcome: "ok"; job: ReplyJobRow; targetAgentId: string };

/**
 * send: 문의 잠금 → 에이전트 선정 → `reply_jobs` insert → `inquiries` 를 `queued`.
 */
export async function runSendJobTransaction(
  inquiryId: string,
  replyText: string
): Promise<SendJobTransactionResult> {
  const pool = getPool();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const inquiry = await findInquiryForSend(client, inquiryId);
    if (!inquiry) {
      await client.query("ROLLBACK");
      return { outcome: "not_found" };
    }

    const targetAgentId = await selectTargetAgentBySiteType(client, inquiry.site_type);
    if (!targetAgentId) {
      await client.query("ROLLBACK");
      return { outcome: "no_agent" };
    }

    const job = await createReplyJob(client, {
      inquiryId,
      siteType: inquiry.site_type,
      targetAgentId,
      replyText,
    });
    await markInquiryQueued(client, inquiryId);

    await client.query("COMMIT");
    return { outcome: "ok", job, targetAgentId };
  } catch (e) {
    try {
      await client.query("ROLLBACK");
    } catch {
      /* ignore */
    }
    throw e;
  } finally {
    client.release();
  }
}

const JOB_RETURNING = `id, inquiry_id, site_type, target_agent_id, reply_text, status,
                queued_at, started_at, finished_at, retry_count, error_message,
                created_at, updated_at`;

export async function getJobById(jobId: string): Promise<ReplyJobRow | null> {
  const result = await query<ReplyJobRow>(
    `SELECT ${JOB_RETURNING}
       FROM reply_jobs
      WHERE id = $1::uuid
      LIMIT 1`,
    [jobId]
  );
  return result.rows[0] ?? null;
}

export interface PullQueuedJobsInput {
  agentId: string;
  siteType: string | null;
  limit: number;
}

/** `queued` 만 조회, 상태 변경 없음 */
export async function pullQueuedJobsForAgent(input: PullQueuedJobsInput): Promise<ReplyJobRow[]> {
  const result = await query<ReplyJobRow>(
    `SELECT ${JOB_RETURNING}
       FROM reply_jobs
      WHERE target_agent_id = $1
        AND status = 'queued'
        AND ($2::text IS NULL OR site_type = $2)
      ORDER BY queued_at ASC, created_at ASC
      LIMIT $3`,
    [input.agentId, input.siteType, input.limit]
  );
  return result.rows;
}

export type JobGuardResult =
  | { outcome: "not_found" }
  | { outcome: "forbidden_agent" }
  | { outcome: "invalid_job_state" };

function guardStart(job: ReplyJobRow, agentId: string): JobGuardResult | null {
  if (job.status === "succeeded" || job.status === "failed") {
    return { outcome: "invalid_job_state" };
  }
  if (job.target_agent_id !== agentId) {
    return { outcome: "forbidden_agent" };
  }
  if (job.status !== "queued") {
    return { outcome: "invalid_job_state" };
  }
  return null;
}

function guardFinish(job: ReplyJobRow, agentId: string): JobGuardResult | null {
  if (job.status === "succeeded" || job.status === "failed") {
    return { outcome: "invalid_job_state" };
  }
  if (job.target_agent_id !== agentId) {
    return { outcome: "forbidden_agent" };
  }
  if (job.status !== "executing") {
    return { outcome: "invalid_job_state" };
  }
  return null;
}

export type StartJobResult = JobGuardResult | { outcome: "ok"; job: ReplyJobRow };

export async function startJobTransaction(
  jobId: string,
  agentId: string,
  startedAt: Date | null
): Promise<StartJobResult> {
  const pool = getPool();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const locked = await client.query<ReplyJobRow>(
      `SELECT ${JOB_RETURNING}
         FROM reply_jobs
        WHERE id = $1::uuid
        FOR UPDATE`,
      [jobId]
    );
    const job = locked.rows[0];
    if (!job) {
      await client.query("ROLLBACK");
      return { outcome: "not_found" };
    }

    const guard = guardStart(job, agentId);
    if (guard) {
      await client.query("ROLLBACK");
      return guard;
    }

    const upd = await client.query<ReplyJobRow>(
      `UPDATE reply_jobs
          SET status = 'executing',
              started_at = COALESCE($2::timestamptz, now()),
              updated_at = now()
        WHERE id = $1::uuid
          AND target_agent_id = $3
          AND status = 'queued'
        RETURNING ${JOB_RETURNING}`,
      [jobId, startedAt, agentId]
    );
    const row = upd.rows[0];
    if (!row) {
      await client.query("ROLLBACK");
      return { outcome: "invalid_job_state" };
    }

    await client.query(
      `UPDATE inquiries
          SET status = 'sending', updated_at = now()
        WHERE id = $1::uuid`,
      [row.inquiry_id]
    );

    await client.query("COMMIT");
    return { outcome: "ok", job: row };
  } catch (e) {
    try {
      await client.query("ROLLBACK");
    } catch {
      /* ignore */
    }
    throw e;
  } finally {
    client.release();
  }
}

export type FinishJobResult = JobGuardResult | { outcome: "ok"; job: ReplyJobRow };

export async function markJobSucceededTransaction(
  jobId: string,
  agentId: string,
  finishedAt: Date | null
): Promise<FinishJobResult> {
  const pool = getPool();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const locked = await client.query<ReplyJobRow>(
      `SELECT ${JOB_RETURNING}
         FROM reply_jobs
        WHERE id = $1::uuid
        FOR UPDATE`,
      [jobId]
    );
    const job = locked.rows[0];
    if (!job) {
      await client.query("ROLLBACK");
      return { outcome: "not_found" };
    }

    const guard = guardFinish(job, agentId);
    if (guard) {
      await client.query("ROLLBACK");
      return guard;
    }

    const upd = await client.query<ReplyJobRow>(
      `UPDATE reply_jobs
          SET status = 'succeeded',
              finished_at = COALESCE($2::timestamptz, now()),
              updated_at = now()
        WHERE id = $1::uuid
          AND target_agent_id = $3
          AND status = 'executing'
        RETURNING ${JOB_RETURNING}`,
      [jobId, finishedAt, agentId]
    );
    const row = upd.rows[0];
    if (!row) {
      await client.query("ROLLBACK");
      return { outcome: "invalid_job_state" };
    }

    await client.query(
      `UPDATE inquiries
          SET status = 'sent', updated_at = now()
        WHERE id = $1::uuid`,
      [row.inquiry_id]
    );

    await client.query("COMMIT");
    return { outcome: "ok", job: row };
  } catch (e) {
    try {
      await client.query("ROLLBACK");
    } catch {
      /* ignore */
    }
    throw e;
  } finally {
    client.release();
  }
}

export async function markJobFailedTransaction(
  jobId: string,
  agentId: string,
  finishedAt: Date | null,
  errorMessage: string
): Promise<FinishJobResult> {
  const pool = getPool();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const locked = await client.query<ReplyJobRow>(
      `SELECT ${JOB_RETURNING}
         FROM reply_jobs
        WHERE id = $1::uuid
        FOR UPDATE`,
      [jobId]
    );
    const job = locked.rows[0];
    if (!job) {
      await client.query("ROLLBACK");
      return { outcome: "not_found" };
    }

    const guard = guardFinish(job, agentId);
    if (guard) {
      await client.query("ROLLBACK");
      return guard;
    }

    const upd = await client.query<ReplyJobRow>(
      `UPDATE reply_jobs
          SET status = 'failed',
              finished_at = COALESCE($2::timestamptz, now()),
              error_message = $4,
              updated_at = now()
        WHERE id = $1::uuid
          AND target_agent_id = $3
          AND status = 'executing'
        RETURNING ${JOB_RETURNING}`,
      [jobId, finishedAt, agentId, errorMessage]
    );
    const row = upd.rows[0];
    if (!row) {
      await client.query("ROLLBACK");
      return { outcome: "invalid_job_state" };
    }

    await client.query(
      `UPDATE inquiries
          SET status = 'failed', updated_at = now()
        WHERE id = $1::uuid`,
      [row.inquiry_id]
    );

    await client.query("COMMIT");
    return { outcome: "ok", job: row };
  } catch (e) {
    try {
      await client.query("ROLLBACK");
    } catch {
      /* ignore */
    }
    throw e;
  } finally {
    client.release();
  }
}
