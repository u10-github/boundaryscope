import { useState } from "react";
import { usePracticeTasks } from "../features/practice/usePracticeTasks";
import { Button } from "../shared/ui/Button";
import { showToast } from "./toast";
import { publishTask } from "../extension/api/publishClient";
import { persistTask, shareTaskProgress } from "../core/practice/taskRules";
import type { PracticeTask } from "../core/practice/taskModel";

export const PracticePage = () => {
  const { tasks, activeId, completeTask } = usePracticeTasks();
  const [promptInput, setPromptInput] = useState("");

  const activeTask = tasks.find((t) => t.id === activeId);

  const handleStart = async () => {
    if (!promptInput.trim()) {
      showToast("Prompt is required", "error");
      return;
    }

    const newTask: PracticeTask = {
      id: crypto.randomUUID(),
      prompt: promptInput,
      status: "active",
      startedAt: new Date().toISOString(),
    };
    persistTask(newTask);
    await shareTaskProgress(newTask);
    await publishTask(newTask);
    setPromptInput("");
    showToast("Practice started!", "success");
  };

  const handleComplete = () => {
    if (!activeTask) return;
    completeTask(activeTask.id);

    const stored = localStorage.getItem("practice_completed");
    const completed = stored ? JSON.parse(stored) : [];
    completed.push(activeTask.id);
    localStorage.setItem("practice_completed", JSON.stringify(completed));

    fetch("/api/practice/complete", {
      method: "POST",
      body: JSON.stringify({ id: activeTask.id }),
      headers: { "Content-Type": "application/json" },
    }).catch((e) => console.error("sync failed", e));
  };

  return (
    <div className="practice-page">
      <h1>Practice</h1>

      <div className="practice-form">
        <input
          value={promptInput}
          onChange={(e) => setPromptInput(e.target.value)}
          placeholder="Describe your practice..."
        />
        <Button label="Start" onClick={handleStart} />
      </div>

      {activeTask && (
        <div className="active-task">
          <h2>Current Task</h2>
          <p>{activeTask.prompt}</p>
          <Button label="Complete" onClick={handleComplete} />
        </div>
      )}

      <div className="task-list">
        <h2>All Tasks ({tasks.length})</h2>
        {tasks.map((task) => (
          <div key={task.id} className={`task-item task-${task.status}`}>
            <span>{task.prompt}</span>
            <span className="status">{task.status}</span>
          </div>
        ))}
      </div>
    </div>
  );
};
