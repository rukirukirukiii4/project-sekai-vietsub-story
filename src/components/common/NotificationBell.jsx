import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useSocial } from "../../contexts/SocialContext";
import { resolveImageUrl } from "../../utils/helpers";

function formatShortTime(iso) {
  if (!iso) return "";
  const diffSec = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (diffSec < 60) return "Vừa xong";
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)} phút trước`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)} giờ trước`;
  return new Date(iso).toLocaleDateString("vi-VN");
}

export default function NotificationBell() {
  const navigate = useNavigate();
  const {
    notifications,
    unreadCount,
    markNotificationRead,
    markAllNotificationsRead,
    deleteNotification,
  } = useSocial();

  const [open, setOpen] = useState(false);
  const boxRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e) => {
      if (boxRef.current && !boxRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [open]);

  const handleClickNotif = (n) => {
    if (!n.is_read) markNotificationRead(n.id);
    setOpen(false);
    if (n.link) navigate(n.link);
  };

  return (
    <div ref={boxRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="relative w-9 h-9 rounded-full border-[1.5px] border-border bg-surface-alt hover:border-accent flex items-center justify-center transition"
        title="Thông báo"
        aria-label="Thông báo"
      >
        <span className="text-base leading-none">🔔</span>
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#ff5588] text-white text-[10px] font-black flex items-center justify-center border-2 border-surface">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-[320px] sm:w-[360px] max-w-[90vw] rounded-2xl bg-surface border-[1.5px] border-border shadow-2xl overflow-hidden z-50">
          <div className="px-4 py-3 border-b border-border bg-surface-alt flex items-center justify-between">
            <span className="text-xs font-extrabold">
              🔔 Thông báo {unreadCount > 0 ? `(${unreadCount} mới)` : ""}
            </span>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllNotificationsRead}
                className="text-[11px] font-bold text-accent hover:underline"
              >
                Đọc tất cả
              </button>
            )}
          </div>

          <div className="max-h-[360px] overflow-y-auto unit-scrollbar divide-y divide-border/60">
            {notifications.length === 0 ? (
              <div className="py-10 text-center text-xs text-muted">
                Chưa có thông báo nào.
              </div>
            ) : (
              notifications.map((n) => (
                <div
                  key={n.id}
                  onClick={() => handleClickNotif(n)}
                  className={`p-3 flex items-start gap-2.5 cursor-pointer transition hover:bg-surface-alt ${
                    !n.is_read ? "bg-accent-soft/60" : ""
                  }`}
                >
                  {n.actor?.avatar_url ? (
                    <img
                      src={resolveImageUrl(n.actor.avatar_url)}
                      alt={n.actor.display_name || "User"}
                      referrerPolicy="no-referrer"
                      className="w-9 h-9 rounded-full object-cover shrink-0 border border-border"
                    />
                  ) : (
                    <div className="w-9 h-9 rounded-full bg-accent text-white text-sm font-black flex items-center justify-center shrink-0">
                      {n.type === "friend_request"
                        ? "🤝"
                        : n.type === "friend_accept"
                        ? "✓"
                        : n.type === "new_story"
                        ? "✨"
                        : n.type === "new_chapter"
                        ? "🎬"
                        : "★"}
                    </div>
                  )}

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold truncate">
                        {n.title}
                      </span>
                      {!n.is_read && (
                        <span className="w-2 h-2 rounded-full bg-accent shrink-0" />
                      )}
                    </div>
                    {n.message && (
                      <p className="text-[11.5px] text-muted leading-snug mt-0.5">
                        {n.message}
                      </p>
                    )}
                    <div className="text-[10px] text-muted mt-1">
                      {formatShortTime(n.created_at)}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteNotification(n.id);
                    }}
                    className="text-[11px] text-muted hover:text-rose-500 px-1"
                    title="Xóa thông báo"
                  >
                    ✕
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}