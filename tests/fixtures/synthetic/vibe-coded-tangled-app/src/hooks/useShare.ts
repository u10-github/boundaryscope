import { useState, useCallback } from "react";
import type { ShareData, NotificationType } from "../types";

export function useShare() {
  const [sharing, setSharing] = useState(false);

  const share = useCallback(async (data: ShareData) => {
    setSharing(true);
    try {
      await navigator.share(data);
      return true;
    } catch {
      return false;
    } finally {
      setSharing(false);
    }
  }, []);

  const buildShareData = useCallback(
    (taskTitle: string, taskId: string): ShareData => ({
      url: `/tasks/${taskId}`,
      title: `Task: ${taskTitle}`,
      text: `Check out this task: ${taskTitle}`,
    }),
    [],
  );

  return { sharing, share, buildShareData };
}

export function useNotification() {
  const [notification, setNotification] = useState<{
    message: string;
    type: NotificationType;
  } | null>(null);

  const notify = useCallback((message: string, type: NotificationType = "info") => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3000);
  }, []);

  return { notification, notify };
}
