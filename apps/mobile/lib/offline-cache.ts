import { openDatabaseSync } from 'expo-sqlite';

export interface CachedTask {
  id: string;
  projectId: string;
  projectName: string;
  title: string;
  description: string | null;
  status: string;
  priority: string;
  assigneeId: string | null;
  assigneeName: string | null;
  dueDate: string | null;
  createdAt: string;
  updatedAt: string;
  cachedAt: string;
}

const db = openDatabaseSync('teamsync.db');

export const offlineCache = {
  async initialize(): Promise<void> {
    try {
      await db.withExclusiveTransactionAsync(async (txn) => {
        await txn.execAsync(
          `CREATE TABLE IF NOT EXISTS tasks (
            id TEXT PRIMARY KEY,
            projectId TEXT NOT NULL,
            projectName TEXT NOT NULL,
            title TEXT NOT NULL,
            description TEXT,
            status TEXT NOT NULL,
            priority TEXT NOT NULL,
            assigneeId TEXT,
            assigneeName TEXT,
            dueDate TEXT,
            createdAt TEXT NOT NULL,
            updatedAt TEXT NOT NULL,
            cachedAt TEXT NOT NULL
          );`,
        );
      });
    } catch (error) {
      console.error('Failed to initialize cache:', error);
    }
  },

  async cacheTasks(tasks: Array<Partial<CachedTask>>): Promise<void> {
    try {
      const cachedAt = new Date().toISOString();
      await db.withExclusiveTransactionAsync(async (txn) => {
        for (const task of tasks) {
          if (!task.id || !task.projectId || !task.projectName || !task.title || !task.status || !task.priority) {
            console.warn('Skipping task with missing required fields:', task.id || 'unknown');
            continue;
          }
          const validTask = task as CachedTask;
          await txn.runAsync(
            `INSERT OR REPLACE INTO tasks (
              id,
              projectId,
              projectName,
              title,
              description,
              status,
              priority,
              assigneeId,
              assigneeName,
              dueDate,
              createdAt,
              updatedAt,
              cachedAt
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
            [
              validTask.id,
              validTask.projectId,
              validTask.projectName,
              validTask.title,
              validTask.description,
              validTask.status,
              validTask.priority,
              validTask.assigneeId,
              validTask.assigneeName,
              validTask.dueDate,
              validTask.createdAt,
              validTask.updatedAt,
              cachedAt,
            ],
          );
        }
      });
    } catch (error) {
      console.error('Failed to cache tasks:', error);
    }
  },

  async getCachedTasks(): Promise<CachedTask[]> {
    try {
      return await db.getAllAsync<CachedTask>('SELECT * FROM tasks ORDER BY dueDate ASC');
    } catch (error) {
      console.error('Failed to get cached tasks:', error);
      return [];
    }
  },

  async getCachedTaskById(taskId: string): Promise<CachedTask | null> {
    try {
      return await db.getFirstAsync<CachedTask>('SELECT * FROM tasks WHERE id = ?', [taskId]);
    } catch (error) {
      console.error('Failed to get cached task:', error);
      return null;
    }
  },

  async clearCache(): Promise<void> {
    try {
      await db.execAsync('DELETE FROM tasks');
    } catch (error) {
      console.error('Failed to clear cache:', error);
    }
  },
};
