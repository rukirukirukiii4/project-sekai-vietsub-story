import { UNITS } from "../../constants/units";
import { resolveImageUrl } from "../../utils/helpers";

export default function ProfileStatsPanel({ readingStats, onOpenEvent }) {
  return (
    <section className="space-y-5">
      <div className="rounded-2xl bg-surface border-[1.5px] border-border p-5 sekai-shadow space-y-4">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-accent flex items-center gap-2">
            <span>📊</span>
            <span>Thống kê đọc Story</span>
          </h2>
          <span className="text-xs font-black text-accent">
            {readingStats.overallPercent}% hoàn thành
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2.5 text-center">
          <div className="p-3 rounded-xl bg-surface-alt border border-border">
            <div className="text-lg sm:text-xl font-black text-accent">
              {readingStats.watchedChapters}
            </div>
            <div className="text-[11px] font-bold text-muted">
              / {readingStats.totalChapters} tập đã xem
            </div>
          </div>
          <div className="p-3 rounded-xl bg-surface-alt border border-border">
            <div className="text-lg sm:text-xl font-black text-emerald-500">
              {readingStats.completedEvents}
            </div>
            <div className="text-[11px] font-bold text-muted">
              / {readingStats.totalEvents} bộ xong 100%
            </div>
          </div>
          <div className="p-3 rounded-xl bg-surface-alt border border-border">
            <div className="text-lg sm:text-xl font-black">
              {readingStats.activeStories.length}
            </div>
            <div className="text-[11px] font-bold text-muted">
              Bộ đã từng mở
            </div>
          </div>
        </div>

        <div className="space-y-2.5 pt-1">
          {["ln", "mmj", "vbs", "wxs", "n25", "vs"].map((unitKey) => {
            const uInfo = UNITS[unitKey];
            const stat = readingStats.byUnit[unitKey] || {
              watched: 0,
              total: 0,
            };
            const pct =
              stat.total > 0
                ? Math.round((stat.watched / stat.total) * 100)
                : 0;

            return (
              <div key={unitKey} className="space-y-1">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="flex items-center gap-1.5">
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: uInfo.color }}
                    />
                    <span>{uInfo.name}</span>
                  </span>
                  <span className="text-muted">
                    {stat.watched}/{stat.total} tập ({pct}%)
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: uInfo.color,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="rounded-2xl bg-surface border-[1.5px] border-border p-5 sekai-shadow space-y-3">
        <h3 className="text-sm font-extrabold">📖 Story đã xem gần đây</h3>
        {readingStats.activeStories.length === 0 ? (
          <p className="text-xs text-muted py-4 text-center">
            Bạn chưa xem tập nào. Hãy quay lại trang chủ chọn một Story nhé!
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {readingStats.activeStories.map(
              ({ ev, watchedCount, totalCount, percent }) => (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => onOpenEvent(ev.id)}
                  className="flex items-center gap-3 p-2.5 rounded-xl bg-surface-alt border border-border hover:border-accent transition text-left"
                >
                  {ev.banner && (
                    <img
                      src={resolveImageUrl(ev.banner)}
                      alt={ev.title}
                      className="w-16 h-8 rounded object-cover shrink-0"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-extrabold truncate">
                      {ev.title}
                    </div>
                    <div className="text-[11px] font-bold text-accent">
                      {watchedCount}/{totalCount} tập ({percent}%)
                    </div>
                  </div>
                </button>
              )
            )}
          </div>
        )}
      </div>
    </section>
  );
}