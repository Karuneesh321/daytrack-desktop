import initSqlJs, { type Database } from "sql.js";
import path from "node:path";
import fs from "node:fs/promises";
import { app } from "electron";

let db: Database | null = null;

const databaseDirectory = () => path.join(app.getPath("userData"), "database");

const databasePath = () => path.join(databaseDirectory(), "daytrack.db");

/**
 * Save database safely to disk.
 * A temporary file prevents an interrupted write
 * from replacing the last valid database.
 */
async function saveDatabase() {
  if (!db) {
    throw new Error("Database has not been initialized");
  }

  const directory = databaseDirectory();
  await fs.mkdir(directory, { recursive: true });

  const data = db.export();
  const temporaryPath = `${databasePath()}.tmp`;

  await fs.writeFile(temporaryPath, Buffer.from(data));
  await fs.rename(temporaryPath, databasePath());
}

/**
 * Initialize or load the DayTrack SQLite database.
 */
export async function initializeDatabase() {
  if (db) return;

  const SQL = await initSqlJs({
    locateFile: (file) =>
      path.join(app.getAppPath(), "node_modules", "sql.js", "dist", file),
  });

  const filePath = databasePath();

  await fs.mkdir(databaseDirectory(), { recursive: true });

  try {
    const existingDatabase = await fs.readFile(filePath);
    db = new SQL.Database(new Uint8Array(existingDatabase));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
      throw error;
    }

    db = new SQL.Database();
  }

  createTables();
  await saveDatabase();

  console.log("DayTrack database initialized:", filePath);
}

/**
 * Create all required tables.
 */
function createTables() {
  if (!db) throw new Error("Database not initialized");

  db.run(`
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      color TEXT DEFAULT '#3B82F6',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      category_id INTEGER,
      scheduled_date TEXT NOT NULL,
      scheduled_time TEXT,
      deadline TEXT,
      progress INTEGER NOT NULL DEFAULT 0
        CHECK(progress BETWEEN 0 AND 100),
      status TEXT NOT NULL DEFAULT 'pending'
        CHECK(status IN ('pending', 'in_progress', 'completed')),
      notes TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      started_at TEXT,
      completed_at TEXT,
      FOREIGN KEY(category_id) REFERENCES categories(id)
        ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS task_activity (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      task_id INTEGER NOT NULL,
      action TEXT NOT NULL,
      old_value TEXT,
      new_value TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY(task_id) REFERENCES tasks(id)
        ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_tasks_date
      ON tasks(scheduled_date);

    CREATE INDEX IF NOT EXISTS idx_tasks_status
      ON tasks(status);

    CREATE INDEX IF NOT EXISTS idx_activity_task
      ON task_activity(task_id);
  `);

  // Add soft-delete support to existing databases.
  const taskColumns = db.exec("PRAGMA table_info(tasks)")[0]?.values ?? [];

  const hasDeletedAt = taskColumns.some((column) => column[1] === "deleted_at");

  if (!hasDeletedAt) {
    db.run("ALTER TABLE tasks ADD COLUMN deleted_at TEXT");
  }

  const categories = [
    ["Personal", "#8B5CF6"],
    ["Learning", "#3B82F6"],
    ["Work", "#F59E0B"],
    ["Project", "#10B981"],
    ["Health", "#EC4899"],
    ["Other", "#64748B"],
  ];

  const insertCategory = db.prepare(`
    INSERT OR IGNORE INTO categories (name, color)
    VALUES (?, ?)
  `);

  try {
    for (const category of categories) {
      insertCategory.run(category);
    }
  } finally {
    insertCategory.free();
  }
}

/**
 * Return the initialized database instance.
 */
export function getDatabase(): Database {
  if (!db) {
    throw new Error("Database has not been initialized");
  }

  return db;
}

/**
 * Persist database changes.
 */
export async function persistDatabase() {
  await saveDatabase();
}
