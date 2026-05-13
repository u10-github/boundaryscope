import { useState, useEffect } from "react";
import { loadTaskFromStorage, type PracticeTask } from "../../core/practice/taskModel";
import { persistTask, shareTaskProgress } from "../../core/practice/taskRules";
import { saveToLocalStore, getFromLocalStore } from "../../extension/storage/localTaskStore";
import { publishTask } from "../../extension/api/publishClient";
import { showToast } from "../../app/toast";

export function usePracticeTasks() {
  const [tasks, setTasks] = useState<PracticeTask[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);

  useEffect(() => {
    const stored = getFromLocalStore("practice_task_ids");
    if (stored) {
      const ids: string[] = JSON.parse(stored);
      const loaded = ids.map((id) => loadTaskFromStorage(id)).filter(Boolean) as PracticeTask[];
      setTasks(loaded);
    }
  }, []);

  const startTask = async (prompt: string) => {
    const newTask: PracticeTask = {
      id: crypto.randomUUID(),
      prompt,
      status: "active",
      startedAt: new Date().toISOString(),
    };
    persistTask(newTask);
    await shareTaskProgress(newTask);
    await publishTask(newTask);
    showToast("Task started", "success");
    setActiveId(newTask.id);
  };

  const completeTask = (id: string) => {
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t;
        const updated: PracticeTask = {
          ...t,
          status: "completed",
          completedAt: new Date().toISOString(),
        };
        persistTask(updated);
        saveToLocalStore(`practice_result_${id}`, JSON.stringify(updated));
        return updated;
      }),
    );
  };

  return { tasks, activeId, startTask, completeTask };
}
