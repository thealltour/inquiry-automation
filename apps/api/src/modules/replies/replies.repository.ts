import { getPool, query } from "../../db/pg";
import type { ReplyDraftRow } from "../inquiries/inquiries.repository";

export interface InquiryForDraftRow {
  id: string;
  site_type: string;
  status: string;
}

export async function findInquiryForDraftWrite(
  inquiryId: string
): Promise<InquiryForDraftRow | null> {
  const result = await query<InquiryForDraftRow>(
    `SELECT id, site_type, status
       FROM inquiries
      WHERE id = $1::uuid
      LIMIT 1`,
    [inquiryId]
  );
  return result.rows[0] ?? null;
}

export async function listReplyDraftsByInquiryId(inquiryId: string): Promise<ReplyDraftRow[]> {
  const result = await query<ReplyDraftRow>(
    `SELECT id, inquiry_id, site_type, reply_text, created_by, created_at, updated_at
       FROM reply_drafts
      WHERE inquiry_id = $1::uuid
      ORDER BY updated_at DESC, created_at DESC`,
    [inquiryId]
  );
  return result.rows;
}

export interface CreateReplyDraftInput {
  inquiryId: string;
  replyText: string;
  createdBy: string;
}

/**
 * 초안 insert + (조건부) inquiry 상태를 `draft_saved` 로 전진.
 * 트랜잭션으로 묶음.
 */
export async function createReplyDraft(input: CreateReplyDraftInput): Promise<ReplyDraftRow | null> {
  const pool = getPool();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const inv = await client.query<InquiryForDraftRow>(
      `SELECT id, site_type, status FROM inquiries WHERE id = $1::uuid FOR UPDATE`,
      [input.inquiryId]
    );
    const parent = inv.rows[0];
    if (!parent) {
      await client.query("ROLLBACK");
      return null;
    }

    const insert = await client.query<ReplyDraftRow>(
      `INSERT INTO reply_drafts (
          inquiry_id, site_type, reply_text, created_by, created_at, updated_at
        ) VALUES ($1::uuid, $2, $3, $4, now(), now())
        RETURNING id, inquiry_id, site_type, reply_text, created_by, created_at, updated_at`,
      [input.inquiryId, parent.site_type, input.replyText, input.createdBy]
    );
    const draft = insert.rows[0];
    if (!draft) {
      await client.query("ROLLBACK");
      throw new Error("createReplyDraft: insert returned no row");
    }

    await client.query(
      `UPDATE inquiries
          SET status = 'draft_saved', updated_at = now()
        WHERE id = $1::uuid
          AND status IN ('detected', 'notified', 'opened')`,
      [input.inquiryId]
    );

    await client.query("COMMIT");
    return draft;
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }
}
