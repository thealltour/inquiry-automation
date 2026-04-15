import { query } from "../../db/pg";

export interface InquiryRow {
  id: string;
  site_type: string;
  external_inquiry_id: string;
  customer_name: string | null;
  subject: string | null;
  content: string | null;
  status: string;
  received_at: Date | null;
  detected_at: Date | null;
  raw_payload: unknown;
  created_at: Date;
  updated_at: Date;
}

export interface ReplyDraftRow {
  id: string;
  inquiry_id: string;
  site_type: string;
  reply_text: string;
  created_by: string | null;
  created_at: Date;
  updated_at: Date;
}

export interface ReplyJobRow {
  id: string;
  inquiry_id: string;
  site_type: string;
  target_agent_id: string;
  reply_text: string;
  status: string;
  queued_at: Date;
  started_at: Date | null;
  finished_at: Date | null;
  retry_count: number;
  error_message: string | null;
  created_at: Date;
  updated_at: Date;
}

export interface DetectInquiryInput {
  siteType: string;
  externalInquiryId: string;
  customerName: string | null;
  subject: string | null;
  content: string | null;
  receivedAt: Date | null;
  rawPayload: Record<string, unknown> | null;
}

export interface DetectInquiryResult {
  inquiryId: string;
  created: boolean;
  deduplicated: boolean;
}

export interface ListInquiriesParams {
  siteType?: string;
  status?: string;
  page: number;
  pageSize: number;
}

export interface ListInquiriesResult {
  items: InquiryRow[];
  total: number;
}

const INQUIRY_SELECT_LIST = `id, site_type, external_inquiry_id, customer_name, subject, content, status,
  received_at, detected_at, raw_payload, created_at, updated_at`;

/**
 * 신규 insert 또는 `(site_type, external_inquiry_id)` 중복 시 기존 행 식별.
 */
export async function detectInquiry(input: DetectInquiryInput): Promise<DetectInquiryResult> {
  const rawJson =
    input.rawPayload === null || input.rawPayload === undefined
      ? null
      : JSON.stringify(input.rawPayload);

  const insertResult = await query<Pick<InquiryRow, "id">>(
    `INSERT INTO inquiries (
        site_type, external_inquiry_id, customer_name, subject, content,
        status, received_at, detected_at, raw_payload, created_at, updated_at
      ) VALUES (
        $1, $2, $3, $4, $5,
        'detected', $6, now(), $7::jsonb,
        now(), now()
      )
      ON CONFLICT (site_type, external_inquiry_id) DO NOTHING
      RETURNING id`,
    [
      input.siteType,
      input.externalInquiryId,
      input.customerName,
      input.subject,
      input.content,
      input.receivedAt,
      rawJson,
    ]
  );

  const inserted = insertResult.rows[0];
  if (inserted) {
    return { inquiryId: inserted.id, created: true, deduplicated: false };
  }

  const existing = await query<Pick<InquiryRow, "id">>(
    `SELECT id FROM inquiries
      WHERE site_type = $1 AND external_inquiry_id = $2
      LIMIT 1`,
    [input.siteType, input.externalInquiryId]
  );
  const row = existing.rows[0];
  if (!row) {
    throw new Error("detectInquiry: conflict without existing row");
  }
  return { inquiryId: row.id, created: false, deduplicated: true };
}

export async function listInquiries(params: ListInquiriesParams): Promise<ListInquiriesResult> {
  const conditions: string[] = [];
  const values: unknown[] = [];
  let p = 1;

  if (params.siteType !== undefined) {
    conditions.push(`site_type = $${p++}`);
    values.push(params.siteType);
  }
  if (params.status !== undefined) {
    conditions.push(`status = $${p++}`);
    values.push(params.status);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  const countResult = await query<{ total: string }>(
    `SELECT COUNT(*)::text AS total FROM inquiries ${where}`,
    values
  );
  const total = Number(countResult.rows[0]?.total ?? "0");

  const limit = params.pageSize;
  const offset = (params.page - 1) * params.pageSize;
  const limitPlaceholder = p;
  const offsetPlaceholder = p + 1;
  const listParams = [...values, limit, offset];

  const listResult = await query<InquiryRow>(
    `SELECT ${INQUIRY_SELECT_LIST}
       FROM inquiries
      ${where}
      ORDER BY received_at DESC NULLS LAST, created_at DESC
      LIMIT $${limitPlaceholder} OFFSET $${offsetPlaceholder}`,
    listParams
  );

  return { items: listResult.rows, total };
}

export async function findInquiryById(id: string): Promise<InquiryRow | null> {
  const result = await query<InquiryRow>(
    `SELECT ${INQUIRY_SELECT_LIST}
       FROM inquiries
      WHERE id = $1::uuid
      LIMIT 1`,
    [id]
  );
  return result.rows[0] ?? null;
}

export async function findLatestDraftByInquiryId(
  inquiryId: string
): Promise<ReplyDraftRow | null> {
  const result = await query<ReplyDraftRow>(
    `SELECT id, inquiry_id, site_type, reply_text, created_by, created_at, updated_at
       FROM reply_drafts
      WHERE inquiry_id = $1::uuid
      ORDER BY updated_at DESC
      LIMIT 1`,
    [inquiryId]
  );
  return result.rows[0] ?? null;
}

export async function findLatestJobByInquiryId(inquiryId: string): Promise<ReplyJobRow | null> {
  const result = await query<ReplyJobRow>(
    `SELECT id, inquiry_id, site_type, target_agent_id, reply_text, status,
            queued_at, started_at, finished_at, retry_count, error_message,
            created_at, updated_at
       FROM reply_jobs
      WHERE inquiry_id = $1::uuid
      ORDER BY updated_at DESC
      LIMIT 1`,
    [inquiryId]
  );
  return result.rows[0] ?? null;
}
