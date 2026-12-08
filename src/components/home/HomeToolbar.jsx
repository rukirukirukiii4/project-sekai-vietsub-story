import { useState } from "react";
import { STORY_FILTERS } from "../../constants/storyFilters";

export default function HomeToolbar({
  search,
  onSearchChange,
  onOpenSideStories,
  overallStats,
  filteredCount,
  storyFilter,
  onStoryFilterChange,
  sortOrder,
  onToggleSortOrder,
}) {
  const [filterMenuOpen, setFilterMenuOpen] = useState(false);

  return (
    <div className="relative z-20 flex flex-wrap items-center justify-between gap-2.5 px-3.5 md:px-5 py-3 bg-[var(--surface)] border-b-[1.5px] border-[var(--border)]">
      <div className="relative flex-1 min-w-[220px] max-w-md">
        <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted">
          <svg
            className="w-4 h-4"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            viewBox="0 0 24 24"
          >
            <circle cx="11" cy="11" r="7" />
            <path strokeLinecap="round" d="m20 20-3.5-3.5" />
          </svg>
        </span>
        <input
          type="text"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Tìm tên event (tiếng Việt hoặc tiếng Nhật)..."
          className="w-full pl-10 pr-8 py-2 rounded-full text-[13px] font-medium bg-[var(--surface-alt)] border-[1.5px] border-[var(--border)] text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-accent transition"
        />
        {search && (
          <button
            type="button"
            onClick={() => onSearchChange("")}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted hover:text-[var(--text)]"
            aria-label="Xóa tìm kiếm"
          >
            ✕
          </button>
        )}
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        <button
          type="button"
          data-bgm-ignore-unlock="true"
          onClick={onOpenSideStories}
          className="h-10 px-4 rounded-full text-xs font-extrabold text-white shadow-sm flex items-center gap-1.5 hover:brightness-110 active:scale-95 transition"
          style={{
            background: "linear-gradient(135deg, #ff6699 0%, #884499 100%)",
          }}
        >
          <span>Side Story</span>
        </button>

        <div
          className="px-3.5 py-1.5 rounded-xl text-white flex items-center gap-2.5 border border-white/15 shadow-sm"
          style={{ backgroundColor: "var(--stage-hud-bg)" }}
          title={`Đã đọc ${overallStats.watchedTotal}/${overallStats.totalChapters} tập`}
        >
          <div className="leading-tight">
            <div className="text-[10px] text-white/75 font-semibold tracking-wide">
              Tỉ lệ hoàn thành
            </div>
            <div className="text-base font-black tracking-tight tabular-nums">
              {overallStats.percent}%
            </div>
          </div>
          <div className="h-7 w-[1px] bg-white/15 hidden sm:block" />
          <div className="hidden sm:block text-[11px] text-white/80 font-semibold leading-tight">
            <div>{filteredCount} truyện</div>
            <div className="text-[10px] text-teal-300">
              {overallStats.watchedTotal}/{overallStats.totalChapters} tập
            </div>
          </div>
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => setFilterMenuOpen((prev) => !prev)}
            className={`h-10 px-3.5 rounded-full flex items-center gap-1.5 text-xs font-bold shadow-sm transition border-[1.5px] ${
              storyFilter !== "all"
                ? "bg-accent text-white border-accent"
                : "bg-[var(--surface-alt)] text-[var(--text)] border-[var(--border)] hover:border-accent"
            }`}
            title="Lọc loại truyện (Key Story, Main Story...)"
          >
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
              <path d="M3 5a1 1 0 0 1 1-1h16a1 1 0 0 1 .78 1.62L14 13.8V19a1 1 0 0 1-1.45.89l-2-1A1 1 0 0 1 10 18v-4.2L3.22 5.62A1 1 0 0 1 3 5z" />
            </svg>
            <span className="hidden sm:inline">
              {STORY_FILTERS.find((f) => f.id === storyFilter)?.label}
            </span>
          </button>

          {filterMenuOpen && (
            <>
              <div
                className="fixed inset-0 z-30"
                onClick={() => setFilterMenuOpen(false)}
              />
              <div className="sekai-glass absolute right-0 mt-2 w-48 rounded-2xl p-1.5 shadow-xl z-40">
                <div className="px-2.5 py-1.5 text-[11px] font-bold text-muted uppercase tracking-wider">
                  Loại truyện
                </div>
                {STORY_FILTERS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => {
                      onStoryFilterChange(f.id);
                      setFilterMenuOpen(false);
                    }}
                    className={`w-full text-left px-3 py-2 rounded-xl text-xs font-bold transition flex items-center justify-between ${
                      storyFilter === f.id
                        ? "bg-accent text-white"
                        : "text-[var(--text)] hover:bg-black/5 dark:hover:bg-white/10"
                    }`}
                  >
                    <span>{f.label}</span>
                    {storyFilter === f.id && <span>✓</span>}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={onToggleSortOrder}
          className="h-10 px-3.5 rounded-full text-xs font-bold text-white border border-white/20 flex items-center gap-1.5 hover:brightness-110 transition shadow-sm"
          style={{ backgroundColor: "var(--stage-hud-bg)" }}
        >
          <span>{sortOrder === "asc" ? "Thứ tự phát hành" : "Mới nhất"}</span>
          <span className="w-5 h-5 rounded-full bg-white text-slate-800 inline-flex items-center justify-center text-[10px]">
            {sortOrder === "asc" ? "▼" : "▲"}
          </span>
        </button>
      </div>
    </div>
  );
}