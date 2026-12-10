import { Fragment, useMemo, useRef, useState, useEffect } from "react";
import { UNITS } from "../../constants/units";
import { getStoryBadge } from "../../constants/storyFilters";
import { resolveImageUrl } from "../../utils/helpers";

function getEventYear(ev) {
  const raw = String(ev?.date || "").trim();
  const match = raw.match(/\b(20\d{2}|19\d{2})\b/);
  return match ? match[1] : raw || "Khác";
}

export default function StoryBannerList({
  events,
  activeEvent,
  selectedUnit,
  filterKey = "",
  getEventProgress,
  onOpenUnitDrawer,
  onSelectEvent,
  onOpenReader,
}) {
  const currentUnitMeta = UNITS[selectedUnit] || UNITS.all;

  const scrollContainerRef = useRef(null);
  const yearRefs = useRef({});
  const isAutoScrollingRef = useRef(false);
  const scrollEndTimerRef = useRef(null);

  const availableYears = useMemo(() => {
    const years = [];
    events.forEach((ev) => {
      const yr = getEventYear(ev);
      if (!years.includes(yr)) years.push(yr);
    });
    return years;
  }, [events]);

  const [visibleYear, setVisibleYear] = useState(availableYears[0] || "");

  // Chỉ reset cuộn lên đầu khi người dùng đổi bộ lọc / tìm kiếm / thứ tự
  useEffect(() => {
    isAutoScrollingRef.current = false;
    setVisibleYear(availableYears[0] || "");
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterKey]);

  // Đồng bộ nếu năm đang chọn không còn trong danh sách sau khi lọc
  useEffect(() => {
    if (availableYears.length > 0 && !availableYears.includes(visibleYear)) {
      setVisibleYear(availableYears[0]);
    }
  }, [availableYears, visibleYear]);

  useEffect(() => {
    return () => {
      if (scrollEndTimerRef.current) clearTimeout(scrollEndTimerRef.current);
    };
  }, []);

  // Cuộn mượt tới đúng năm được bấm
  const handleJumpToYear = (yr) => {
    setVisibleYear(yr);

    const container = scrollContainerRef.current;
    const target = yearRefs.current[yr];
    if (!container || !target) return;

    isAutoScrollingRef.current = true;
    if (scrollEndTimerRef.current) clearTimeout(scrollEndTimerRef.current);
    scrollEndTimerRef.current = setTimeout(() => {
      isAutoScrollingRef.current = false;
    }, 800);

    const containerRect = container.getBoundingClientRect();
    const targetRect = target.getBoundingClientRect();
    const topOffset =
      targetRect.top - containerRect.top + container.scrollTop - 12;

    container.scrollTo({
      top: Math.max(0, topOffset),
      behavior: "smooth",
    });
  };

  // Tự động cập nhật nút năm sáng lên khi cuộn tay
  const handleScroll = () => {
    if (isAutoScrollingRef.current) return;

    const container = scrollContainerRef.current;
    if (!container || availableYears.length === 0) return;

    const isAtBottom =
      container.scrollTop + container.clientHeight >=
      container.scrollHeight - 16;

    if (isAtBottom) {
      const lastYear = availableYears[availableYears.length - 1];
      setVisibleYear((prev) => (prev === lastYear ? prev : lastYear));
      return;
    }

    const containerTop = container.getBoundingClientRect().top;
    let current = availableYears[0];

    for (const yr of availableYears) {
      const el = yearRefs.current[yr];
      if (!el) continue;
      if (el.getBoundingClientRect().top - containerTop <= 48) {
        current = yr;
      } else {
        break;
      }
    }

    setVisibleYear((prev) => (prev === current ? prev : current));
  };

  return (
    <div className="relative order-2 lg:order-1 bg-[var(--surface-alt)] lg:border-r-[1.5px] border-t-[1.5px] lg:border-t-0 border-[var(--border)] flex flex-col">
      <div className="lg:absolute lg:inset-0 flex flex-col">
        {/* Thanh nhảy nhanh theo năm */}
        {availableYears.length > 1 && (
          <div className="relative z-30 shrink-0 px-3 py-2 border-b border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-sm flex items-center gap-1.5 overflow-x-auto unit-scrollbar">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-muted shrink-0 pr-0.5">
              Năm:
            </span>
            {availableYears.map((yr) => {
              const isYearActive = visibleYear === yr;
              return (
                <button
                  key={yr}
                  type="button"
                  onClick={() => handleJumpToYear(yr)}
                  className={`shrink-0 px-2.5 py-1 rounded-full text-[11px] font-extrabold transition border cursor-pointer ${
                    isYearActive
                      ? "bg-accent text-white border-accent shadow-xs"
                      : "bg-[var(--surface-alt)] text-muted border-[var(--border)] hover:border-accent hover:text-[var(--text)]"
                  }`}
                >
                  {yr}
                </button>
              );
            })}
          </div>
        )}

        {/* Khu vực danh sách cuộn + nút Drawer Nhóm */}
        <div className="relative lg:flex-1 lg:min-h-0">
          <button
            type="button"
            onClick={onOpenUnitDrawer}
            className="absolute left-0 top-1/2 -translate-y-1/2 z-20 py-3.5 px-2 rounded-r-2xl text-white border border-l-0 border-white/20 shadow-lg flex flex-col items-center gap-1 hover:pl-3 transition-all"
            style={{ backgroundColor: "var(--stage-drawer-tab)" }}
            title="Lọc theo nhóm nhạc"
          >
            <span className="text-base font-black leading-none">›</span>
            <span className="text-[10px] font-extrabold tracking-tight">
              Nhóm
            </span>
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

          <div
            ref={scrollContainerRef}
            onScroll={handleScroll}
            className="max-h-[420px] lg:max-h-none lg:h-full overflow-y-auto sekai-banner-scroll flex flex-col gap-3.5 pl-14 pr-6 py-4"
          >
            {events.map((ev, index) => {
              const currentYear = getEventYear(ev);
              const prevYear =
                index > 0 ? getEventYear(events[index - 1]) : null;
              const showYearLabel = currentYear !== prevYear;

              const isSelected = activeEvent?.id === ev.id;
              const uInfo = UNITS[ev.unit] || UNITS.all;
              const badge = getStoryBadge(ev, uInfo.color);
              const prog = getEventProgress?.(ev) || { percent: 0 };
              const isDone = prog.percent >= 100;

              return (
                <Fragment key={ev.id}>
                  {showYearLabel && (
                    <div
                      ref={(el) => {
                        if (el) {
                          yearRefs.current[currentYear] = el;
                        } else {
                          delete yearRefs.current[currentYear];
                        }
                      }}
                      className={`flex items-center gap-2.5 select-none ${
                        index > 0 ? "pt-2" : ""
                      }`}
                    >
                      <span className="px-3 py-0.5 rounded-full text-[11px] font-black tracking-wider bg-[var(--surface)] border-[1.5px] border-[var(--border)] text-accent shadow-xs shrink-0">
                        {currentYear}
                      </span>
                      <div className="h-[1.5px] flex-1 bg-gradient-to-r from-[var(--border)] via-[var(--border)]/60 to-transparent" />
                    </div>
                  )}

                  <button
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
                      title={
                        isDone ? "Đã đọc hoàn thành" : "Còn tập chưa đọc"
                      }
                    >
                      {isDone ? "✓" : "!"}
                    </span>
                  </button>
                </Fragment>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}