import { v4 } from "uuid";
import { loadTasks, saveTasks } from "./storage";
import { fetchTasks, createTask } from "./api";
import type { Task, TaskDTO } from "../types";

export function generateId(): string {
  return v4();
}

export function timestampToDate(ts: number): string {
  return new Date(ts).toISOString();
}

export function getDefaultTasks(): Task[] {
  return [{ id: generateId(), title: "Sample task", done: false }];
}

export async function syncFromApi(): Promise<Task[]> {
  const dtos = await fetchTasks();
  return dtos.map((dto: TaskDTO) => ({
    id: String(dto.taskId),
    title: dto.taskName,
    done: dto.isCompleted,
    dueDate: dto.deadline,
  }));
}

export async function addTaskAndSync(title: string): Promise<void> {
  const local = loadTasks();
  local.push({ id: generateId(), title, done: false });
  saveTasks(local);
  await createTask(title);
}

export function makeTaskUrl(id: string): string {
  return `/tasks/${id}`;
}

export function truncate(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max)}...` : text;
}

export function getTaskStatusLabel(task: Task): string {
  return task.done ? "完了" : "未完了";
}
