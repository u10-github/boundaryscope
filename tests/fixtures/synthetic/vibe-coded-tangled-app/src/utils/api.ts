import { API_BASE } from "../constants";

type RequestOptions = {
  method: string;
  body?: unknown;
};

async function request<T>(path: string, opts?: RequestOptions): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    method: opts?.method ?? "GET",
    headers: { "Content-Type": "application/json" },
    body: opts?.body ? JSON.stringify(opts.body) : undefined,
  });
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return res.json() as Promise<T>;
}

export function fetchTasks() {
  return request<TaskDTO[]>("/tasks");
}

export function createTask(title: string) {
  return request<TaskDTO>("/tasks", { method: "POST", body: { title } });
}

export function deleteTask(id: string) {
  return request<void>(`/tasks/${id}`, { method: "DELETE" });
}

import type { TaskDTO } from "../types";
