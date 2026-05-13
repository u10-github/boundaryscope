import { showToast } from "../../app/toast";
import type { PracticeTask } from "../../core/practice/taskModel";

type PublishResult = { ok: boolean; error?: string };

export async function publishTask(task: PracticeTask): Promise<PublishResult> {
  try {
    const res = await fetch("/api/publish", {
      method: "POST",
      body: JSON.stringify({ id: task.id, prompt: task.prompt }),
      headers: { "Content-Type": "application/json" },
    });
    if (!res.ok) {
      showToast("Publish failed", "error");
      return { ok: false, error: `HTTP ${res.status}` };
    }
    showToast("Task published", "success");
    return { ok: true };
  } catch (e) {
    const err = e as Error;
    showToast(err.message, "error");
    return { ok: false, error: err.message };
  }
}

export async function batchPublishTasks(tasks: PracticeTask[]): Promise<void> {
  const results = await Promise.allSettled(tasks.map(publishTask));
  const failed = results.filter((r) => r.status === "rejected").length;
  if (failed > 0) {
    showToast(`${failed} tasks failed to publish`, "error");
  }
}
