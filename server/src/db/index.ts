import initSqlJs, { Database } from 'sql.js';
import { config } from '../config.js';
import { initializeDatabase } from './schema.js';
import fs from 'fs';
import path from 'path';

let db: Database;

export async function initDb(): Promise<Database> {
  const SQL = await initSqlJs();

  const dbDir = path.dirname(config.db.path);
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }

  // Load existing DB if it exists
  if (fs.existsSync(config.db.path)) {
    const buffer = fs.readFileSync(config.db.path);
    db = new SQL.Database(buffer);
  } else {
    db = new SQL.Database();
  }

  initializeDatabase(db);
  saveDb(); // save initial state

  // Auto-save every 30 seconds
  setInterval(saveDb, 30000);

  return db;
}

export function saveDb(): void {
  if (!db) return;
  try {
    const data = db.export();
    const buffer = Buffer.from(data);
    fs.writeFileSync(config.db.path, buffer);
  } catch (err) {
    console.error('[DB] Save error:', err);
  }
}

export function getDb(): Database {
  if (!db) throw new Error('Database not initialized. Call initDb() first.');
  return db;
}

export default { getDb, initDb, saveDb };
