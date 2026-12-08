import { UNITS } from "../../constants/units";
import { getStoryBadge } from "../../constants/storyFilters";
import { resolveImageUrl } from "../../utils/helpers";

export default function StoryBannerList({
  events,
  activeEvent,
  selectedUnit,
  getEventProgress,
  onOpenUnitDrawer,
  onSelectEvent,
  onOpenReader,
}) {
  const currentUnitMeta = UNITS[selectedUnit] || UNITS.all;

  return (
    <div className="relative order-2 lg:order-1 bg-[var(--surface-alt)] lg:border-r-[1.5px] border-t-[1.5px] lg:border-t-0 border-[var(--border)]">
      <button
        type="button"
        onClick={onOpenUnitDrawer}
        className="absolute left-0 top-1/2 -translate-y-1/2 z-20 py-3.5 px-2 rounded-r-2xl text-white border border-l-0 border-white/20 shadow-lg flex flex-col items-center gap-1 hover:pl-3 transition-all"
        style={{ backgroundColor: "var(--stage-drawer-tab)" }}
        title="Lọc theo nhóm nhạc"
      >
        <span className="text-base font-black leading-none">›</span>
        <span className="text-[10px] font-extrabold tracking-tight">Nhóm</span>
        <span
          className="text-[9px] font-bold px-1.5 py-0.5 rounded-full max-w-[54px] truncate"
          style={{
            backgroundColor: currentUnitMeta.color || "#00ccbb",
          }}
        >
          {selectedUnit === "all"
            ? "Tất cả"
            : currentUnitMeta.shortName || currentUnitMeta.name}
        </span>
      </button>

      <div className="lg:absolute lg:inset-0 max-h-[420px] lg:max-h-none overflow-y-auto sekai-banner-scroll flex flex-col gap-3.5 pl-14 pr-6 py-4">
        {events.map((ev) => {
          const isSelected = activeEvent?.id === ev.id;
          const uInfo = UNITS[ev.unit] || UNITS.all;
          const badge = getStoryBadge(ev, uInfo.color);
          const prog = getEventProgress?.(ev) || { percent: 0 };
          const isDone = prog.percent >= 100;

          return (
            <button
              key={ev.id}
              type="button"
              data-bgm-ignore-unlock="true"
              onClick={() => onSelectEvent(ev)}
              onDoubleClick={() => onOpenReader(ev)}
              className={`group relative w-full text-left rounded-xl overflow-visible transition-all duration-200 shrink-0 ${
                isSelected
                  ? "translate-x-2 scale-[1.02] z-10"
                  : "opacity-85 hover:opacity-100 hover:translate-x-1"
              }`}
            >
              <div
                className={`relative w-full aspect-[5/2] rounded-xl overflow-hidden border-2 transition-all ${
                  isSelected
                    ? "border-accent shadow-[0_6px_20px_var(--accent-muted)]"
                    : "border-[var(--border)] group-hover:border-accent/60"
                }`}
              >
                <img
                  src={resolveImageUrl(ev.banner)}
                  alt={ev.title}
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />

                <div
                  className="sekai-ribbon absolute top-0 left-0 pl-2.5 pr-4 py-0.5 text-[10px] font-extrabold text-white tracking-wide shadow flex items-center gap-1"
                  style={{ backgroundColor: badge.bg }}
                >
                  <span>{badge.icon}</span>
                  <span>{badge.text}</span>
                </div>

                <div className="absolute inset-x-0 bottom-0 px-2.5 pb-1.5 pt-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12px] font-extrabold text-white drop-shadow line-clamp-1">
                      {ev.title}
                    </span>
                    <span className="text-[10px] font-bold text-teal-200 shrink-0">
                      {prog.percent}%
                    </span>
                  </div>
                  <div className="mt-1 h-1 w-full rounded-full bg-white/25 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${prog.percent}%`,
                        backgroundColor: isDone
                          ? "#4ade80"
                          : uInfo.color || "#5ce6d6",
                      }}
                    />
                  </div>
                </div>
              </div>

              <span
                className={`absolute -top-2 -right-2 w-5 h-5 rounded-full text-[11px] font-black text-white flex items-center justify-center shadow-md border border-white/90 ${
                  isDone ? "bg-emerald-500" : "bg-[#ff5588]"
                }`}
                title={isDone ? "Đã đọc hoàn thành" : "Còn tập chưa đọc"}
              >
                {isDone ? "✓" : "!"}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}