import { getDatabase, persistDatabase } from "../database/database";

export interface CreateTaskInput {
  title: string;
  category: string;
  time?: string;
  scheduledDate?: string;
}

export interface TaskRecord {
  id: number;
  title: string;
  category: string;
  scheduledDate: string;
  time: string;
  progress: number;
  status: "pending" | "in_progress" | "completed";
  createdAt: string;
  updatedAt: string;
  startedAt: string | null;
  completedAt: string | null;
}

function getLocalDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function queryRows<T>(
  sql: string,
  params: (string | number | null)[] = [],
): T[] {
  const db = getDatabase();
  const statement = db.prepare(sql);

  try {
    statement.bind(params);

    const rows: T[] = [];

    while (statement.step()) {
      rows.push(statement.getAsObject() as T);
    }

    return rows;
  } finally {
    statement.free();
  }
}

export async function createTask(input: CreateTaskInput): Promise<TaskRecord> {
  const db = getDatabase();

  const title = input.title.trim();
  const category = input.category.trim();

  if (!title) {
    throw new Error("Task title cannot be empty");
  }

  const categoryRows = queryRows<{ id: number }>(
    "SELECT id FROM categories WHERE name = ?",
    [category],
  );

  if (categoryRows.length === 0) {
    throw new Error("Invalid task category");
  }

  const now = new Date().toISOString();
  const scheduledDate = input.scheduledDate || getLocalDate();
  const scheduledTime = input.time || null;

  db.run(
    `INSERT INTO tasks (
      title,
      category_id,
      scheduled_date,
      scheduled_time,
      progress,
      status,
      created_at,
      updated_at
    ) VALUES (?, ?, ?, ?, 0, 'pending', ?, ?)`,
    [title, categoryRows[0].id, scheduledDate, scheduledTime, now, now],
  );

  const result = db.exec("SELECT last_insert_rowid() AS id");
  const taskId = Number(result[0].values[0][0]);

  db.run(
    `INSERT INTO task_activity (
      task_id, action, new_value, created_at
    ) VALUES (?, 'created', ?, ?)`,
    [taskId, title, now],
  );

  await persistDatabase();

  const tasks = queryRows<TaskRecord>(
    `SELECT
      tasks.id,
      tasks.title,
      categories.name AS category,
      tasks.scheduled_date AS scheduledDate,
      COALESCE(tasks.scheduled_time, '') AS time,
      tasks.progress,
      tasks.status,
      tasks.created_at AS createdAt,
      tasks.updated_at AS updatedAt,
      tasks.started_at AS startedAt,
      tasks.completed_at AS completedAt
    FROM tasks
    LEFT JOIN categories ON categories.id = tasks.category_id
    WHERE tasks.id = ?`,
    [taskId],
  );

  return tasks[0];
}

export function getTasks(date = getLocalDate()): TaskRecord[] {
  return queryRows<TaskRecord>(
    `SELECT
      tasks.id,
      tasks.title,
      categories.name AS category,
      tasks.scheduled_date AS scheduledDate,
      COALESCE(tasks.scheduled_time, '') AS time,
      tasks.progress,
      tasks.status,
      tasks.created_at AS createdAt,
      tasks.updated_at AS updatedAt,
      tasks.started_at AS startedAt,
      tasks.completed_at AS completedAt
    FROM tasks
    LEFT JOIN categories ON categories.id = tasks.category_id
   WHERE tasks.scheduled_date = ?
     AND tasks.deleted_at IS NULL
    ORDER BY
      CASE WHEN tasks.scheduled_time IS NULL THEN 1 ELSE 0 END,
      tasks.scheduled_time ASC,
      tasks.created_at ASC`,
    [date],
  );
}

export function getAllTasks(): TaskRecord[] {
  return queryRows<TaskRecord>(
    `SELECT
      tasks.id,
      tasks.title,
      categories.name AS category,
      tasks.scheduled_date AS scheduledDate,
      COALESCE(tasks.scheduled_time, '') AS time,
      tasks.progress,
      tasks.status,
      tasks.created_at AS createdAt,
      tasks.updated_at AS updatedAt,
      tasks.started_at AS startedAt,
      tasks.completed_at AS completedAt
    FROM tasks
    LEFT JOIN categories ON categories.id = tasks.category_id
    WHERE tasks.deleted_at IS NULL
    ORDER BY tasks.scheduled_date DESC, tasks.created_at DESC`,
  );
}

export async function updateTaskProgress(
  id: number,
  progress: number,
): Promise<void> {
  const db = getDatabase();

  if (!Number.isInteger(progress) || progress < 0 || progress > 100) {
    throw new Error("Progress must be an integer between 0 and 100");
  }

  const existing = queryRows<{
    progress: number;
    started_at: string | null;
  }>("SELECT progress, started_at FROM tasks WHERE id = ?", [id]);

  if (existing.length === 0) {
    throw new Error("Task not found");
  }

  const oldProgress = existing[0].progress;
  const now = new Date().toISOString();

  const status =
    progress === 100 ? "completed" : progress > 0 ? "in_progress" : "pending";

  const completedAt = progress === 100 ? now : null;
  const startedAt = progress > 0 ? existing[0].started_at || now : null;

  db.run(
    `UPDATE tasks
     SET progress = ?,
         status = ?,
         updated_at = ?,
         started_at = ?,
         completed_at = ?
     WHERE id = ?`,
    [progress, status, now, startedAt, completedAt, id],
  );

  db.run(
    `INSERT INTO task_activity (
      task_id, action, old_value, new_value, created_at
    ) VALUES (?, 'progress_updated', ?, ?, ?)`,
    [id, String(oldProgress), String(progress), now],
  );

  await persistDatabase();
}

export async function deleteTask(id: number): Promise<void> {
  const db = getDatabase();
  const now = new Date().toISOString();

  const existing = queryRows<{ title: string }>(
    `SELECT title FROM tasks
     WHERE id = ? AND deleted_at IS NULL`,
    [id],
  );

  if (existing.length === 0) {
    throw new Error("Task not found");
  }

  db.run(
    `UPDATE tasks
     SET deleted_at = ?,
         updated_at = ?
     WHERE id = ?`,
    [now, now, id],
  );

  db.run(
    `INSERT INTO task_activity (
      task_id, action, old_value, new_value, created_at
    ) VALUES (?, 'deleted', ?, ?, ?)`,
    [id, existing[0].title, "deleted", now],
  );

  await persistDatabase();
}

export async function carryForwardOverdueTasks(): Promise<number> {
  const db = getDatabase();
  const today = getLocalDate();
  const now = new Date().toISOString();

  const overdueTasks = queryRows<{
    id: number;
    scheduled_date: string;
  }>(
    `SELECT id, scheduled_date
     FROM tasks
     WHERE scheduled_date < ?
       AND status != 'completed'`,
    [today],
  );

  if (overdueTasks.length === 0) {
    console.log("No overdue tasks found.");
    return 0;
  }

  for (const task of overdueTasks) {
    db.run(
      `UPDATE tasks
       SET scheduled_date = ?,
           updated_at = ?
       WHERE id = ?`,
      [today, now, task.id],
    );

    db.run(
      `INSERT INTO task_activity (
        task_id, action, old_value, new_value, created_at
      ) VALUES (?, 'carried_forward', ?, ?, ?)`,
      [task.id, task.scheduled_date, today, now],
    );
  }

  await persistDatabase();

  console.log(`Carried forward ${overdueTasks.length} overdue task(s).`);

  return overdueTasks.length;
}

export interface TaskActivityRecord {
  id: number;
  taskId: number;
  taskTitle: string;
  action: string;
  oldValue: string | null;
  newValue: string | null;
  createdAt: string;
}

export function getTaskActivity(): TaskActivityRecord[] {
  return queryRows<TaskActivityRecord>(
    `SELECT
      task_activity.id,
      task_activity.task_id AS taskId,
      tasks.title AS taskTitle,
      task_activity.action,
      task_activity.old_value AS oldValue,
      task_activity.new_value AS newValue,
      task_activity.created_at AS createdAt
    FROM task_activity
    INNER JOIN tasks ON tasks.id = task_activity.task_id
    ORDER BY task_activity.created_at DESC,
             task_activity.id DESC`,
  );
}
