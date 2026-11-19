
import { useEffect, useState } from "react";
import {
  Bell,
  CheckCheck,
  RefreshCw,
  Clock3,
  AlertCircle,
  Inbox,
} from "lucide-react";

import {
  getNotifications,
  getUnreadNotificationCount,
  markNotificationAsRead,
} from "../services/notificationService";
import { useWebSocket } from "../context/WebSocketContext";
export default function DepartmentNotificationsSection({
  title = "Department Notifications",
  description = "Stay updated about incidents assigned to your department.",
  loadingMessage = "Loading department notifications...",
  emptyMessage = "Notifications will appear here when incidents are assigned to your department.",
}) {
  const { lastMessage } = useWebSocket();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState(null);

  async function loadNotifications(showRefresh = false) {
    try {
      if (showRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const [notificationData, countData] = await Promise.all([
        getNotifications(),
        getUnreadNotificationCount(),
      ]);

      setNotifications(
        Array.isArray(notificationData) ? notificationData : []
      );

      setUnreadCount(countData.unread_count ?? 0);
    } catch (err) {
      setError(err.message || "Unable to load notifications.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    loadNotifications();
  }, []);
  useEffect(() => {
  if (!lastMessage) return;

  if (lastMessage.type === "notification") {
    loadNotifications(true);
  }
}, [lastMessage]);
  async function handleMarkAsRead(notificationId) {
    try {
      setUpdatingId(notificationId);
      setError("");

      await markNotificationAsRead(notificationId);

      await loadNotifications(true);
    } catch (err) {
      setError(err.message || "Unable to update notification.");
    } finally {
      setUpdatingId(null);
    }
  }

  function formatDate(dateValue) {
    if (!dateValue) return "Date unavailable";

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) {
      return "Date unavailable";
    }

    return date.toLocaleString();
  }

  const filteredNotifications =
    filter === "unread"
      ? notifications.filter((item) => !item.is_read)
      : notifications;

  const totalCount = notifications.length;

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
        <RefreshCw className="mx-auto mb-3 animate-spin text-blue-900" size={28} />
        <p className="text-sm text-slate-500">
          {loadingMessage}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
           {title}
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            {description}
          </p>
        </div>

        <button
          onClick={() => loadNotifications(true)}
          disabled={refreshing}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
        >
          <RefreshCw
            size={16}
            className={refreshing ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <p>{error}</p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">
                Total Notifications
              </p>
              <h3 className="mt-2 text-3xl font-bold text-slate-900">
                {totalCount}
              </h3>
            </div>

            <div className="rounded-xl bg-blue-50 p-3 text-blue-900">
              <Bell size={24} />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">
                Unread Notifications
              </p>
              <h3 className="mt-2 text-3xl font-bold text-orange-600">
                {unreadCount}
              </h3>
            </div>

            <div className="rounded-xl bg-orange-50 p-3 text-orange-600">
              <Inbox size={24} />
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-lg font-bold text-slate-900">
          Recent Notifications
        </h3>

        <div className="flex gap-2">
          <button
            onClick={() => setFilter("all")}
            className={`rounded-lg px-4 py-2 text-sm font-medium ${
              filter === "all"
                ? "bg-blue-900 text-white"
                : "border border-slate-200 bg-white text-slate-600"
            }`}
          >
            All
          </button>

          <button
            onClick={() => setFilter("unread")}
            className={`rounded-lg px-4 py-2 text-sm font-medium ${
              filter === "unread"
                ? "bg-blue-900 text-white"
                : "border border-slate-200 bg-white text-slate-600"
            }`}
          >
            Unread ({unreadCount})
          </button>
        </div>
      </div>

      <div className="space-y-3">
        {filteredNotifications.map((notification) => (
          <div
            key={notification.id}
            className={`rounded-2xl border bg-white p-5 shadow-sm ${
              notification.is_read
                ? "border-slate-200"
                : "border-blue-200 bg-blue-50/40"
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex min-w-0 items-start gap-3">
                <div
                  className={`rounded-xl p-3 ${
                    notification.is_read
                      ? "bg-slate-100 text-slate-600"
                      : "bg-blue-100 text-blue-900"
                  }`}
                >
                  <Bell size={21} />
                </div>

                <div className="min-w-0">
                  <h4 className="font-bold text-slate-900">
                    {notification.title}
                  </h4>

                  <p className="mt-1 text-sm leading-6 text-slate-600">
                    {notification.message}
                  </p>

                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500">
                    {notification.incident_id != null && (
                      <span>
                        Incident #{notification.incident_id}
                      </span>
                    )}

                    <span className="inline-flex items-center gap-1">
                      <Clock3 size={13} />
                      {formatDate(notification.created_at)}
                    </span>
                  </div>
                </div>
              </div>

              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  notification.is_read
                    ? "bg-slate-100 text-slate-600"
                    : "bg-blue-100 text-blue-800"
                }`}
              >
                {notification.is_read ? "Read" : "Unread"}
              </span>
            </div>

            {!notification.is_read && (
              <div className="mt-4 flex justify-end">
                <button
                  onClick={() => handleMarkAsRead(notification.id)}
                  disabled={updatingId === notification.id}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-900 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
                >
                  <CheckCheck size={16} />
                  {updatingId === notification.id
                    ? "Updating..."
                    : "Mark as read"}
                </button>
              </div>
            )}
          </div>
        ))}

        {filteredNotifications.length === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <Inbox className="mx-auto mb-3 text-slate-400" size={38} />

            <h4 className="font-semibold text-slate-800">
              {filter === "unread"
                ? "No unread notifications"
                : "No notifications yet"}
            </h4>

            <p className="mt-2 text-sm text-slate-500">
              {filter === "unread"
                ? "You're all caught up."
                : emptyMessage}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
