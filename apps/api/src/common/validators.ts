import type { AgentStatus, InquiryStatus } from "@customer-inquiry-automation/types";

const AGENT_STATUSES: readonly AgentStatus[] = ["online", "offline", "busy", "error"];

const INQUIRY_STATUSES: readonly InquiryStatus[] = [
  "detected",
  "notified",
  "opened",
  "draft_saved",
  "queued",
  "sending",
  "sent",
  "failed",
];

/** `sites.site_type` / `browser_agents.site_type` 에 맞는 짧은 키 형식 (DB varchar(128)) */
const SITE_TYPE_PATTERN = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,127}$/;

export function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

export function validateSiteTypeFormat(siteType: string): boolean {
  return SITE_TYPE_PATTERN.test(siteType);
}

export function isAgentStatus(value: string): value is AgentStatus {
  return (AGENT_STATUSES as readonly string[]).includes(value);
}

export function isInquiryStatus(value: string): value is InquiryStatus {
  return (INQUIRY_STATUSES as readonly string[]).includes(value);
}

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
  return UUID_V4.test(value.trim());
}

/** JSON 에서 `null` / 생략은 null, 빈 문자열도 null */
export function optionalTrimmedString(
  value: unknown,
  max: number,
  fieldName: string
): string | null {
  if (value === undefined || value === null) return null;
  if (typeof value !== "string") {
    throw new ValidationError(`${fieldName} must be a string`);
  }
  const t = value.trim();
  if (t.length === 0) return null;
  if (t.length > max) {
    throw new ValidationError(`${fieldName} must be at most ${max} characters`);
  }
  return t;
}

export function parseOptionalIsoTimestamp(value: unknown, fieldName = "value"): Date | null {
  if (value === undefined || value === null || value === "") return null;
  if (typeof value !== "string") {
    throw new ValidationError(`${fieldName} must be a string`);
  }
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) {
    throw new ValidationError(`${fieldName} must be a valid ISO-8601 datetime`);
  }
  return d;
}

export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ValidationError";
  }
}
