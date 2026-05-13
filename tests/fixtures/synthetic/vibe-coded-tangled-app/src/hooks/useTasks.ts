import { useState, useCallback, useEffect } from "react";
import { loadTasks, saveTasks } from "../utils/storage";
import { syncFromApi, addTaskAndSync } from "../utils/helpers";
import type { Task, TaskFormData, FormErrors } from "../types";

export function useTasks() {
  const [tasks, setTasks] = useState<Task[]>(() => loadTasks());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    syncFromApi()
      .then((remote) => {
        setTasks(remote);
        saveTasks(remote);
        setError(null);
      })
      .catch((e: Error) => {
        setError(e.message);
        setTasks(loadTasks());
      })
      .finally(() => setLoading(false));
  }, []);

  const addTask = useCallback(async (data: TaskFormData) => {
    const errors: FormErrors = {};
    if (!data.title.trim()) errors.title = "Title is required";
    if (Object.keys(errors).length > 0) return errors;

    try {
      await addTaskAndSync(data.title);
      const updated = loadTasks();
      setTasks(updated);
      return {};
    } catch (e) {
      const err = e as Error;
      setError(err.message);
      return { title: err.message };
    }
  }, []);

  const toggleTask = useCallback((id: string) => {
    setTasks((prev) => {
      const next = prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t));
      saveTasks(next);
      return next;
    });
  }, []);

  const deleteTask = useCallback((id: string) => {
    setTasks((prev) => {
      const next = prev.filter((t) => t.id !== id);
      saveTasks(next);
      fetch(`/api/tasks/${id}`, { method: "DELETE" }).catch(() => {});
      return next;
    });
  }, []);

  return { tasks, loading, error, addTask, toggleTask, deleteTask };
}
