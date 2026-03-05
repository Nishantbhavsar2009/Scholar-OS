/**
 * SQLite Database Setup for Scholar OS Bridge
 * Uses better-sqlite3 for synchronous, durable local storage.
 */

import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

let db;

/**
 * Initialize the SQLite database and create tables if they don't exist.
 */
export function initDB() {
  const dbPath = process.env.DB_PATH || path.join(__dirname, 'scholar_os.sqlite');
  db = new Database(dbPath);

  // Enable WAL mode for better concurrency
  db.pragma('journal_mode = WAL');
  // Disable FK enforcement so Dexie integer IDs don't clash with bridge UUID task IDs
  db.pragma('foreign_keys = OFF');

  // Create tables
  db.exec(`
    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      priority TEXT DEFAULT 'medium',
      status TEXT DEFAULT 'active',
      due_date TEXT,
      subject TEXT DEFAULT 'General',
      tags TEXT DEFAULT '[]',
      created_at TEXT NOT NULL,
      updated_at TEXT
    );

    CREATE TABLE IF NOT EXISTS macro_runs (
      id TEXT PRIMARY KEY,
      macro_id TEXT NOT NULL,
      params TEXT DEFAULT '{}',
      status TEXT DEFAULT 'pending',
      preview_result TEXT,
      execution_result TEXT,
      undo_hints TEXT DEFAULT '[]',
      created_at TEXT NOT NULL,
      executed_at TEXT,
      undone_at TEXT
    );

    CREATE TABLE IF NOT EXISTS execution_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      run_id TEXT,
      step_type TEXT NOT NULL,
      step_data TEXT,
      status TEXT DEFAULT 'pending',
      result TEXT,
      timestamp TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      task_id TEXT,
      subject TEXT NOT NULL,
      start_time TEXT NOT NULL,
      end_time TEXT,
      duration_minutes INTEGER DEFAULT 0,
      notes TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS scheduled_events (
      id TEXT PRIMARY KEY,
      task_id TEXT,
      title TEXT NOT NULL,
      start_time TEXT NOT NULL,
      end_time TEXT NOT NULL,
      subject TEXT,
      status TEXT DEFAULT 'active',
      undo_hint TEXT,
      created_at TEXT NOT NULL
    );
  `);

  // Safe migrations for existing databases — add missing columns without error
  const safeMigrations = [
    `ALTER TABLE tasks ADD COLUMN updated_at TEXT`,
    `ALTER TABLE scheduled_events ADD COLUMN undo_hint TEXT`,
  ];
  for (const sql of safeMigrations) {
    try { db.exec(sql); } catch (_) { /* column already exists, ignore */ }
  }

  console.log('[DB] SQLite initialized at', dbPath);
  return db;
}

/**
 * Get the database instance.
 */
export function getDB() {
  if (!db) throw new Error('Database not initialized. Call initDB() first.');
  return db;
}

export default { initDB, getDB };
