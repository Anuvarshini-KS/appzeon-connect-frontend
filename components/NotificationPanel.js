"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { api } from "../lib/api";
import { formatWhen } from "../lib/format";
import { Icon, paths } from "./icons";
import { Avatar } from "./ui";

function notificationTitle(item) {
  if (item.type === "assignment") {
    return `${item.from_name || "Someone"} assigned a task to you`;
  }
  if (item.type === "status_change") {
    return `${item.from_name || "Someone"} changed status`;
  }
  return `${item.from_name || "Someone"} mentioned you`;
}

export function NotificationBell({ onOpen }) {
  const pathname = usePathname();
  const [unread, setUnread] = useState(0);

  function loadCount() {
    api.notifications.unreadCount().then((data) => setUnread(data.count || 0)).catch(() => {});
  }

  useEffect(() => {
    loadCount();
    const id = setInterval(loadCount, 15000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    loadCount();
  }, [pathname]);

  useEffect(() => {
    function onRefresh() {
      loadCount();
    }
    window.addEventListener("notifications:refresh", onRefresh);
    return () => window.removeEventListener("notifications:refresh", onRefresh);
  }, []);

  return (
    <button
      type="button"
      onClick={onOpen}
      className="relative grid h-10 w-10 place-items-center rounded-xl bg-white text-slate-500 hover:text-[#6d5efc]"
      aria-label="Notifications"
    >
      <Icon d={paths.bell} size={16} />
      {unread > 0 && (
        <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-[#6d5efc] px-1 text-[11px] font-bold text-white ring-2 ring-white">
          {unread > 99 ? "99+" : unread}
        </span>
      )}
    </button>
  );
}

export function NotificationSidebar({ open, onClose }) {
  const router = useRouter();
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(false);

  function loadList() {
    setLoading(true);
    api.notifications
      .list()
      .then((data) => {
        setItems(data.items || []);
        setUnread(data.unread || 0);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    if (!open) return undefined;
    loadList();
    function onEsc(e) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onEsc);
    return () => document.removeEventListener("keydown", onEsc);
  }, [open, onClose]);

  async function openNotification(item) {
    try {
      if (!item.is_read) {
        await api.notifications.markRead(item.id);
        setUnread((c) => Math.max(0, c - 1));
        setItems((prev) => prev.map((n) => (n.id === item.id ? { ...n, is_read: true } : n)));
        window.dispatchEvent(new Event("notifications:refresh"));
      }
    } catch {}
    if (item.task_id) router.push(`/tasks/${item.task_id}`);
    onClose();
  }

  async function markAll() {
    try {
      await api.notifications.markAllRead();
      setUnread(0);
      setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
      window.dispatchEvent(new Event("notifications:refresh"));
    } catch {}
  }

  if (!open) return null;

  return (
    <>
      <button type="button" className="fixed inset-0 z-40 bg-slate-900/25" aria-label="Close notifications" onClick={onClose} />
      <aside className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#f0ecf7] bg-[#f7f5ff] px-5 py-4">
          <div>
            <h2 className="text-lg font-semibold text-[#221c33]">Notifications</h2>
            <p className="text-xs text-slate-400">{unread ? `${unread} unread` : "You're all caught up"}</p>
          </div>
          <div className="flex items-center gap-2">
            {unread > 0 && (
              <button type="button" onClick={markAll} className="rounded-lg px-2 py-1 text-xs font-medium text-[#6d5efc] hover:bg-white">
                Mark all read
              </button>
            )}
            <button type="button" onClick={onClose} className="grid h-9 w-9 place-items-center rounded-xl text-slate-500 hover:bg-white" aria-label="Close">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
                <path d="M6 6l12 12M18 6 6 18" />
              </svg>
            </button>
          </div>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">
          {loading && items.length === 0 && <p className="px-5 py-10 text-center text-sm text-slate-400">Loading...</p>}
          {!loading && items.length === 0 && <p className="px-5 py-10 text-center text-sm text-slate-400">No notifications yet</p>}
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => openNotification(item)}
              className={`flex w-full items-start gap-3 border-b border-[#f3f0f8] px-5 py-4 text-left transition hover:bg-[#faf9fd] ${item.is_read ? "" : "bg-[#f7f5ff]"}`}
            >
              <Avatar name={item.from_name} size={36} />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-[#221c33]">{notificationTitle(item)}</span>
                <span className="mt-0.5 block truncate text-sm text-slate-600">{item.task_title}</span>
                {item.comment_preview && (
                  <span className="mt-1 block text-xs text-slate-500">
                    {item.type === "status_change" ? item.comment_preview : item.comment_preview}
                  </span>
                )}
                <span className="mt-2 block text-[11px] text-slate-400">{formatWhen(item.created_at)}</span>
              </span>
              {!item.is_read && <span className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-[#6d5efc]" />}
            </button>
          ))}
        </div>
      </aside>
    </>
  );
}
