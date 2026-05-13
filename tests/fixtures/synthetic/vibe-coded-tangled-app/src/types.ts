export type Task = {
  id: string;
  title: string;
  done: boolean;
  dueDate?: string;
};

export type TaskDTO = {
  taskId: number;
  taskName: string;
  isCompleted: boolean;
  deadline?: string;
};

export type TaskFormData = {
  title: string;
  dueDate: string;
};

export type TaskCardProps = {
  task: Task;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
};

export type StorageSchema = {
  tasks: Task[];
  lastSync: string;
};

export type FormErrors = {
  title?: string;
  dueDate?: string;
};

export type ApiResponse<T> = {
  data: T;
  ok: boolean;
  error?: string;
};

export type NotificationType = "success" | "error" | "info";

export type ShareData = {
  url: string;
  title: string;
  text: string;
};
