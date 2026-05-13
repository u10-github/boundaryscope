import type { TaskCardProps } from "../types";
import { formatDisplayDate } from "../utils/format";
import { useNotification } from "../hooks/useShare";
import { useShare } from "../hooks/useShare";

export const TaskCard = ({ task, onToggle, onDelete }: TaskCardProps) => {
  const { notify } = useNotification();
  const { share, buildShareData } = useShare();

  const handleShare = async () => {
    const data = buildShareData(task.title, task.id);
    const ok = await share(data);
    if (ok) {
      notify("Task shared!", "success");
    } else {
      notify("Share failed", "error");
    }
  };

  const handleDelete = () => {
    localStorage.removeItem(`task_${task.id}_cache`);
    onDelete(task.id);
    notify("Task deleted", "info");
  };

  return (
    <div className={`task-card ${task.done ? "done" : ""}`}>
      <input type="checkbox" checked={task.done} onChange={() => onToggle(task.id)} />
      <span>{task.title}</span>
      {task.dueDate && <small>{formatDisplayDate(task.dueDate)}</small>}
      <button onClick={handleShare}>Share</button>
      <button onClick={handleDelete}>Delete</button>
    </div>
  );
};
