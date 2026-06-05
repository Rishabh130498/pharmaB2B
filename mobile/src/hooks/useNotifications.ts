import { useNotificationStore } from '../store/notificationStore';

export function useNotifications() {
  const notifications = useNotificationStore((state) => state.notifications);
  const unreadCount = useNotificationStore((state) => state.unreadCount);
  const clearNotifications = useNotificationStore((state) => state.clearNotifications);
  const markAllAsRead = useNotificationStore((state) => state.markAllAsRead);

  const lastNotification = notifications.length > 0 ? notifications[0] : null;

  return {
    unreadCount,
    lastNotification,
    clearNotifications,
    markAllAsRead,
  };
}
