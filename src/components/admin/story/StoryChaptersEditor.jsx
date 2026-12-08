const CREDIT_FIELDS = [
  { key: "trans", label: "Trans", placeholder: "Ruki" },
  { key: "pr", label: "PR", placeholder: "Hasa" },
  { key: "edit", label: "Edit", placeholder: "Hatsume" },
  { key: "encode", label: "Encode", placeholder: "Ruki" },
  { key: "qc", label: "QC", placeholder: "Ruki" },
];

export default function StoryChaptersEditor({
  chapters,
  onAddChapter,
  onUpdateChapter,
  onUpdateChapterCredit,
  onCopyFromPrev,
  onApplyToAll,
  onRemoveChapter,
}) {
  return (
    <section className="bg-surface border-[1.5px] border-border rounded-2xl p-4 md:p-5 sekai-shadow space-y-3">
      <div className="flex items-center justify-between gap-2 flex-wrap border-b border-border pb-3">
        <div>
          <h2 className="text-base font-extrabold">
            2. Danh sách Chapter & Credits từng tập ({chapters.length} tập)
          </h2>
          <p className="text-xs text-muted">
            Tối thiểu 1 tập. Ô EP hỗ trợ số (1, 2) hoặc chữ (OP, LN...).
          </p>
        </div>
        <button
          type="button"
          onClick={onAddChapter}
          className="px-4 py-2 rounded-full text-xs font-extrabold bg-accent text-white hover:brightness-105 transition"
        >
          + Thêm Chapter
        </button>
      </div>

      <div className="space-y-3">
        {chapters.map((ch, idx) => {
          const chCredits = ch.credits || {};

          return (
            <div
              key={idx}
              className="p-3.5 rounded-xl bg-surface-alt border-[1.5px] border-border space-y-3"
            >
              <div className="grid grid-cols-1 md:grid-cols-[90px_1fr_1fr_auto] gap-2.5 items-center">
                <input
                  type="text"
                  value={ch.ep}
                  onChange={(e) => onUpdateChapter(idx, "ep", e.target.value)}
                  placeholder="EP"
                  className="w-full px-3 py-2 rounded-lg text-xs font-bold text-center border border-border bg-surface outline-none focus:border-accent"
                />
                <input
                  type="text"
                  value={ch.title}
                  onChange={(e) => onUpdateChapter(idx, "title", e.target.value)}
                  placeholder={`Tên tập ${idx + 1}...`}
                  className="w-full px-3 py-2 rounded-lg text-xs border border-border bg-surface outline-none focus:border-accent"
                />
                <input
                  type="text"
                  value={ch.youtube}
                  onChange={(e) =>
                    onUpdateChapter(idx, "youtube", e.target.value)
                  }
                  placeholder="https://youtu.be/..."
                  className="w-full px-3 py-2 rounded-lg text-xs border border-border bg-surface outline-none focus:border-accent"
                />
                <button
                  type="button"
                  disabled={chapters.length <= 1}
                  onClick={() => onRemoveChapter(idx)}
                  className="px-3 py-2 rounded-lg text-xs font-bold border border-rose-500/30 text-rose-500 hover:bg-rose-500 hover:text-white disabled:opacity-35 disabled:cursor-not-allowed transition"
                >
                  Xóa
                </button>
              </div>

              <div className="pt-2.5 border-t border-dashed border-border space-y-2">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-[11px] font-extrabold text-muted">
                    Credits tập {ch.ep || idx + 1}:
                  </span>

                  <div className="flex items-center gap-1.5 flex-wrap">
                    {idx > 0 && (
                      <button
                        type="button"
                        onClick={() => onCopyFromPrev(idx)}
                        className="px-2.5 py-1 rounded-full text-[11px] font-bold border border-border bg-surface hover:border-accent hover:text-accent transition"
                      >
                        Giống tập trên
                      </button>
                    )}
                    {chapters.length > 1 && idx === 0 && (
                      <button
                        type="button"
                        onClick={() => onApplyToAll(0)}
                        className="px-2.5 py-1 rounded-full text-[11px] font-bold border border-accent/50 bg-accent-soft text-accent hover:bg-accent hover:text-white transition"
                      >
                        Áp dụng cho tất cả tập
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
                  {CREDIT_FIELDS.map((cf) => (
                    <div key={cf.key}>
                      <label className="block text-[10px] font-bold text-muted mb-0.5">
                        {cf.label}
                      </label>
                      <input
                        type="text"
                        list="sekai-credit-names"
                        value={chCredits[cf.key] || ""}
                        onChange={(e) =>
                          onUpdateChapterCredit(idx, cf.key, e.target.value)
                        }
                        placeholder={cf.placeholder}
                        className="w-full px-2.5 py-1.5 rounded-lg text-xs border border-border bg-surface outline-none focus:border-accent"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}