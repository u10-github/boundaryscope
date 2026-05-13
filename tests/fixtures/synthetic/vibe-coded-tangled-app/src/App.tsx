import { useState, useEffect } from "react";
import { Header } from "./components/Header";
import { TaskCard } from "./components/TaskCard";
import { Modal } from "./components/Modal";
import { useTasks } from "./hooks/useTasks";
import { useNotification } from "./hooks/useShare";
import { loadSettings, saveTasks } from "./utils/storage";
import { fetchTasks } from "./utils/api";
import { pluralize } from "./utils/format";
import type { Task, TaskDTO } from "./types";

export function App() {
  const { tasks, loading, error, addTask, toggleTask, deleteTask } = useTasks();
  const { notification, notify } = useNotification();
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);
  useEffect(() => {
    const s = loadSettings();
    document.title = `${s.theme ?? "default"} - TaskApp`;
  }, []);

  useEffect(() => {
    fetchTasks()
      .then((dtos: TaskDTO[]) => {
        const mapped: Task[] = dtos.map((d) => ({
          id: String(d.taskId),
          title: d.taskName,
          done: d.isCompleted,
          dueDate: d.deadline,
        }));
        saveTasks(mapped);
      })
      .catch((e: Error) => {
        console.error("Sync failed", e);
        notify("Sync failed", "error");
      });
  }, [notify]);

  const handleSubmit = async () => {
    if (!title.trim()) {
      setValidationError("Title is required");
      return;
    }
    setValidationError(null);
    const result = await addTask({ title, dueDate: "" });
    if (result.title) {
      setValidationError(result.title);
      return;
    }
    setTitle("");
    setShowForm(false);
    notify("Task added", "success");
  };

  const handleDeleteWithConfirm = (id: string) => {
    const task = tasks.find((t) => t.id === id);
    if (task && !task.done) {
      const ok = window.confirm("Delete incomplete task?");
      if (!ok) return;
    }
    deleteTask(id);
  };

  return (
    <div className="app">
      <Header taskCount={tasks.length} />

      {notification && (
        <div className={`notification notification-${notification.type}`}>
          {notification.message}
        </div>
      )}

      <main>
        <h2>
          Tasks ({tasks.length} {pluralize(tasks.length, "item")})
        </h2>

        {loading && <p>Loading...</p>}
        {error && <p className="error">Error: {error}</p>}

        <button onClick={() => setShowForm(true)}>Add Task</button>

        <div className="task-list">
          {tasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              onToggle={toggleTask}
              onDelete={handleDeleteWithConfirm}
            />
          ))}
        </div>
      </main>

      <Modal open={showForm} title="Add Task" onClose={() => setShowForm(false)}>
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Task title" />
        {validationError && <p className="error">{validationError}</p>}
        <button onClick={handleSubmit}>Save</button>
      </Modal>
    </div>
  );
}
