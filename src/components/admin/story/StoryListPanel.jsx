export default function StoryListPanel({ events, onEdit, onDelete }) {
  return (
    <section className="bg-surface border-[1.5px] border-border rounded-2xl p-4 md:p-5 sekai-shadow space-y-3">
      <h3 className="text-sm font-extrabold">
        Danh sách Story hiện có ({events.length})
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
        {events.map((ev) => (
          <div
            key={ev.id}
            className="flex items-center justify-between gap-3 p-3 rounded-xl bg-surface-alt border border-border"
          >
            <div className="min-w-0">
              <div className="text-xs font-extrabold truncate">{ev.title}</div>
              <div className="text-[11px] text-muted truncate">
                ID: {ev.id} • {ev.chapters?.length || 0} tập •{" "}
                {ev.cards?.length || 0} thẻ{ev.bgm ? " • Có BGM" : ""}
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => onEdit(ev)}
                className="px-3 py-1.5 rounded-lg text-xs font-bold border border-border bg-surface hover:border-accent hover:text-accent transition"
              >
                Sửa
              </button>
              <button
                type="button"
                onClick={() => onDelete(ev)}
                className="px-2.5 py-1.5 rounded-lg text-xs font-bold border border-rose-500/30 text-rose-500 hover:bg-rose-500 hover:text-white transition"
              >
                Xóa
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}