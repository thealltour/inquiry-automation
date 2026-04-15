import { Pool, type QueryResult, type QueryResultRow } from "pg";

let pool: Pool | null = null;

/**
 * 공유 `pg.Pool` 싱글톤. `DATABASE_URL` 환경 변수를 사용합니다.
 */
export function getPool(): Pool {
  if (!pool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString || connectionString.trim() === "") {
      throw new Error("DATABASE_URL is not set or empty");
    }
    pool = new Pool({
      connectionString,
      max: 10,
    });
  }
  return pool;
}

/**
 * 파라미터 바인딩 쿼리 실행.
 */
export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params?: unknown[]
): Promise<QueryResult<T>> {
  return getPool().query<T>(text, params);
}
