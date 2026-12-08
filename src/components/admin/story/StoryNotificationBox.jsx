export default function StoryNotificationBox({
  sendNotif,
  onToggleSendNotif,
  notifMode,
  onNotifModeChange,
  notifChapterLabel,
  onNotifChapterLabelChange,
  customNotifTitle,
  onCustomTitleChange,
  customNotifMsg,
  onCustomMsgChange,
  computedNotif,
}) {
  return (
    <section className="bg-surface border-[1.5px] border-border rounded-2xl p-4 md:p-5 sekai-shadow space-y-3">
      <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
        <input
          type="checkbox"
          checked={sendNotif}
          onChange={(e) => onToggleSendNotif(e.target.checked)}
          className="w-4 h-4 accent-[var(--accent)] rounded"
        />
        <span className="text-sm font-extrabold">
          Gửi thông báo ra mắt / tập mới tới tất cả thành viên khi lưu
        </span>
      </label>

      {sendNotif && (
        <div className="p-3.5 rounded-xl bg-surface-alt border border-border space-y-3">
          <div className="flex flex-wrap gap-2">
            {[
              { id: "new_event", label: "Ra mắt Event mới" },
              { id: "new_chapter", label: "Cập nhật tập mới" },
              { id: "custom", label: "Tự soạn nội dung" },
            ].map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => onNotifModeChange(mode.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold border transition ${
                  notifMode === mode.id
                    ? "bg-accent text-white border-accent"
                    : "bg-surface border-border hover:border-accent"
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>

          {notifMode === "new_chapter" && (
            <div className="max-w-xs">
              <label className="block text-[11px] font-bold text-muted mb-1">
                Số tập / Tên tập cập nhật (ví dụ: 5 hoặc 5 - 8)
              </label>
              <input
                type="text"
                value={notifChapterLabel}
                onChange={(e) => onNotifChapterLabelChange(e.target.value)}
                placeholder="Ví dụ: 5"
                className="w-full px-3 py-2 rounded-lg text-xs border border-border bg-surface outline-none focus:border-accent"
              />
            </div>
          )}

          {notifMode === "custom" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-bold text-muted mb-1">
                  Tiêu đề thông báo
                </label>
                <input
                  type="text"
                  value={customNotifTitle}
                  onChange={(e) => onCustomTitleChange(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg text-xs border border-border bg-surface outline-none focus:border-accent"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-muted mb-1">
                  Nội dung thông báo
                </label>
                <input
                  type="text"
                  value={customNotifMsg}
                  onChange={(e) => onCustomMsgChange(e.target.value)}
                  placeholder="Nhập nội dung..."
                  className="w-full px-3 py-2 rounded-lg text-xs border border-border bg-surface outline-none focus:border-accent"
                />
              </div>
            </div>
          )}

          <div className="p-2.5 rounded-lg bg-surface border border-dashed border-accent/50 text-xs">
            <span className="font-bold text-muted">Xem trước: </span>
            <strong className="text-accent">{computedNotif.title}</strong> —{" "}
            <span className="font-semibold">{computedNotif.message}</span>
          </div>
        </div>
      )}
    </section>
  );
}