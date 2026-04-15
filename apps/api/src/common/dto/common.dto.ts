/**
 * 공통 쿼리·응답 DTO (API JSON, camelCase).
 * DB 컬럼(snake_case)과의 매핑은 이후 repository 레이어에서 수행.
 */

export interface PaginationQueryDto {
  page?: number;
  pageSize?: number;
}

export interface PaginatedMetaDto {
  total: number;
  page: number;
  pageSize: number;
}

export interface PaginatedResponseDto<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ServerTimeDto {
  serverTime: string;
}

export interface OkDto {
  ok: true;
}

export interface ApiErrorDto {
  ok: false;
  error: string;
  message?: string;
}

/** POST /push/devices */
export interface RegisterPushDeviceRequestDto {
  deviceToken: string;
  platform?: "ios" | "android";
}

export type RegisterPushDeviceResponseDto = OkDto;
