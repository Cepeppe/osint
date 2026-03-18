import { getDb } from './index.js';

export function runSql(sql: string, params: unknown[] = []): void {
  const db = getDb();
  const stmt = db.prepare(sql);
  stmt.bind(params as (string | number | null | Uint8Array)[]);
  stmt.step();
  stmt.free();
}

export function runMany(sql: string, paramSets: unknown[][]): void {
  const db = getDb();
  const stmt = db.prepare(sql);
  for (const params of paramSets) {
    try {
      stmt.bind(params as (string | number | null | Uint8Array)[]);
      stmt.step();
      stmt.reset();
    } catch {
      stmt.reset();
      // duplicate or constraint violation, skip
    }
  }
  stmt.free();
}

export function queryAll(sql: string, params: unknown[] = []): Record<string, unknown>[] {
  const db = getDb();
  const stmt = db.prepare(sql);
  if (params.length > 0) {
    stmt.bind(params as (string | number | null | Uint8Array)[]);
  }

  const results: Record<string, unknown>[] = [];
  while (stmt.step()) {
    const row = stmt.getAsObject();
    results.push(row as Record<string, unknown>);
  }
  stmt.free();
  return results;
}

export function queryOne(sql: string, params: unknown[] = []): Record<string, unknown> | null {
  const results = queryAll(sql, params);
  return results[0] || null;
}

export function exec(sql: string): void {
  const db = getDb();
  db.exec(sql);
}
