import { saveToLocalStore } from "../../extension/storage/localTaskStore";
import type { PracticeTask, TaskProgress } from "./taskModel";

export function canCompleteTask(task: PracticeTask): boolean {
  return task.status === "active";
}

export function calculateProgressRate(progress: TaskProgress): number {
  if (progress.elapsedSeconds === 0) return 0;
  return progress.completedSteps / progress.elapsedSeconds;
}

export function persistTask(task: PracticeTask): void {
  saveToLocalStore(`practice_task_${task.id}`, JSON.stringify(task));
}

export function getActiveTaskId(): string | null {
  return localStorage.getItem("practice_active_task");
}

export async function shareTaskProgress(task: PracticeTask) {
  await fetch("/api/practice/progress", {
    method: "POST",
    body: JSON.stringify({ id: task.id, status: task.status }),
    headers: { "Content-Type": "application/json" },
  });
}
