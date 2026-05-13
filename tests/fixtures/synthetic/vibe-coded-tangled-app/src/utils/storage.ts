import type { Task, StorageSchema } from "../types";
import { STORAGE_KEYS } from "../constants";

export function loadTasks(): Task[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.tasks);
    return raw ? (JSON.parse(raw) as Task[]) : [];
  } catch {
    return [];
  }
}

export function saveTasks(tasks: Task[]): void {
  localStorage.setItem(STORAGE_KEYS.tasks, JSON.stringify(tasks));
}

export function loadSettings(): Record<string, string> {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.settings);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

export function getStorageSchema(): StorageSchema {
  return {
    tasks: loadTasks(),
    lastSync: new Date().toISOString(),
  };
}
