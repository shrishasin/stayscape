"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Bell, CheckCheck, Trash2, Sparkles } from "lucide-react";
import { useStayScapeStore } from "@/store/useStayScapeStore";
import { useCurrentUser } from "@/hooks/useAuth";
import { formatTimeAgo } from "@/utils/format";

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const { user } = useCurrentUser();
  const notifications = useStayScapeStore((s) => s.notifications);
  const markRead = useStayScapeStore((s) => s.markNotificationRead);
  const markAllRead = useStayScapeStore((s) => s.markAllNotificationsRead);
  const deleteNotification = useStayScapeStore((s) => s.deleteNotification);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  if (!user) return null;

  const userNotifs = notifications.filter((n) => n.userId === user.id);
  const unreadCount = userNotifs.filter((n) => !n.read).length;

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Notifications"
        className="relative flex h-10 w-10 items-center justify-center rounded-full border border-[#E8E6E1] bg-white text-[#252525] transition hover:border-[#174C3C]/30 hover:bg-[#FAF9F6]"
      >
        <Bell className="h-4.5 w-4.5" />
        {unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-[#E99B5B] px-1 text-[10px] font-bold text-white">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.97 }}
            transition={{ duration: 0.16 }}
            className="absolute right-0 mt-2 w-80 sm:w-96 overflow-hidden rounded-2xl border border-[#E8E6E1] bg-white shadow-xl z-50"
          >
            <div className="flex items-center justify-between border-b border-[#E8E6E1] px-4 py-3">
              <div>
                <h4 className="text-sm font-semibold text-[#252525]">
                  Notifications
                </h4>
                <p className="text-xs text-[#777777]">
                  {unreadCount} unread updates
                </p>
              </div>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={() => void markAllRead()}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-[#174C3C] hover:bg-[#174C3C]/8"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  Mark all read
                </button>
              )}
            </div>

            <div className="max-h-80 overflow-y-auto divide-y divide-[#E8E6E1]">
              {userNotifs.length === 0 ? (
                <div className="flex flex-col items-center justify-center px-4 py-10 text-center">
                  <Sparkles className="mb-2 h-6 w-6 text-[#A8BBA0]" />
                  <p className="text-sm font-medium text-[#252525]">
                    All caught up
                  </p>
                  <p className="text-xs text-[#777777]">
                    No notifications right now.
                  </p>
                </div>
              ) : (
                userNotifs.map((n) => (
                  <div
                    key={n.id}
                    className={`flex items-start justify-between gap-3 px-4 py-3 transition ${
                      n.read ? "bg-white" : "bg-[#FAF9F6]"
                    }`}
                  >
                    <Link
                      href={n.link || "/account?tab=notifications"}
                      onClick={() => {
                        markRead(n.id);
                        setOpen(false);
                      }}
                      className="flex-1 min-w-0"
                    >
                      <div className="flex items-center gap-2">
                        {!n.read && (
                          <span className="h-2 w-2 shrink-0 rounded-full bg-[#E99B5B]" />
                        )}
                        <p className="truncate text-sm font-medium text-[#252525]">
                          {n.title}
                        </p>
                      </div>
                      <p className="mt-0.5 line-clamp-2 text-xs text-[#777777]">
                        {n.message}
                      </p>
                      <span className="mt-1 block text-[11px] text-[#777777]/80">
                        {formatTimeAgo(n.createdAt)}
                      </span>
                    </Link>
                    <button
                      type="button"
                      onClick={() => deleteNotification(n.id)}
                      aria-label="Delete notification"
                      className="rounded-lg p-1 text-[#777777] hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>

            {user.role === "guest" && (
              <div className="border-t border-[#E8E6E1] bg-[#FAF9F6] px-4 py-2.5 text-center">
                <Link
                  href="/account?tab=notifications"
                  onClick={() => setOpen(false)}
                  className="text-xs font-medium text-[#174C3C] hover:underline"
                >
                  Open Notification Centre
                </Link>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
