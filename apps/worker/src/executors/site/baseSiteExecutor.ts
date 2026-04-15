/**
 * 사이트 전용 executor 는 `JobExecutor` 계약을 따릅니다.
 * 구현체는 이 디렉터리(`site/`)에 두고, `executorFactory` 에서 `resolvedSiteType` 으로 선택합니다.
 */
export type { JobExecutor, JobExecutorResult } from "../baseExecutor";
