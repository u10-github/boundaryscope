import { getFromLocalStore } from "../../extension/storage/localTaskStore";

export type PracticeTask = {
  id: string;
  prompt: string;
  status: "pending" | "active" | "completed" | "abandoned";
  startedAt?: string;
  completedAt?: string;
};

export type TaskProgress = {
  taskId: string;
  elapsedSeconds: number;
  completedSteps: number;
};

export function loadTaskFromStorage(taskId: string): PracticeTask | null {
  const raw = getFromLocalStore(`practice_task_${taskId}`);
  if (!raw) return null;
  return JSON.parse(raw) as PracticeTask;
}
