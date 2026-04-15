/**
 * DB `sites.site_type` 및 타 테이블의 `site_type` FK와 동일한 문자열 키.
 * (예: seed 시 `site_a`, `site_b` — 실제 값은 운영 정책에 맞게 확정)
 */
export type SiteType = string;

/** `sites` 행 — 스키마 컬럼과 1:1 (JSON/API 직렬화 시 ISO8601 문자열 권장) */
export interface Site {
  id: string;
  site_type: SiteType;
  display_name: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

/** `site_configs` 행 */
export interface SiteConfig {
  id: string;
  site_type: SiteType;
  config_json: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}
