export const APP_NAME = "TaskApp";

export const API_BASE = "/api/v1";

export const STORAGE_KEYS = {
  tasks: "taskapp_tasks",
  settings: "taskapp_settings",
  lastSync: "taskapp_last_sync",
} as const;

export const ROUTES = {
  home: "/",
  tasks: "/tasks",
  settings: "/settings",
} as const;

export const COLORS = {
  primary: "#3b82f6",
  danger: "#ef4444",
  success: "#22c55e",
} as const;
