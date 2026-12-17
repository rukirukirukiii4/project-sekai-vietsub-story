import { useState, useEffect, useMemo, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { UNITS } from "../constants/units";
import { getStoryBadge } from "../constants/storyFilters";
import { setDynamicAccent, resolveImageUrl } from "../utils/helpers";
import { useAuth } from "../contexts/AuthContext";
import { useData } from "../contexts/DataContext";
import { useBgm } from "../contexts/BgmContext";
import MobileStoryTabs from "../components/common/MobileStoryTabs";
import HomeToolbar from "../components/home/HomeToolbar";
import StoryBannerList from "../components/home/StoryBannerList";
import StoryShowcase from "../components/home/StoryShowcase";
import UnitFilterDrawer from "../components/home/UnitFilterDrawer";
import StoryInfoModal from "../components/home/StoryInfoModal";
import MobileFilterDropdown from "../components/home/MobileFilterDropdown";

function getEventYear(ev) {
  const raw = String(ev?.date || "").trim();
  const match = raw.match(/\b(20\d{2}|19\d{2})\b/);
  return match ? match[1] : raw || "";
}

export default function HomePage({ selectedUnits = [], onUnitsChange }) {
  const navigate = useNavigate();
  const { getEventProgress } = useAuth();
  const { events: eventsData, characters } = useData();
  const { playEventBgm, stopBgm, playVoice } = useBgm();

  const [search, setSearch] = useState("");
  const [selectedYear, setSelectedYear] = useState("all");
  const [selectedStoryTypes, setSelectedStoryTypes] = useState([]);
  const [onlyUnread, setOnlyUnread] = useState(false);

  const [sortOrder, setSortOrder] = useState("asc");
  const [activeId, setActiveId] = useState(eventsData[0]?.id || null);

  const [unitDrawerOpen, setUnitDrawerOpen] = useState(false);
  const [infoModalOpen, setInfoModalOpen] = useState(false);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [mobileStatsOpen, setMobileStatsOpen] = useState(false);
  const lastPlayedKeyRef = useRef(null);

  const availableYears = useMemo(() => {
    const years = new Set();
    eventsData.forEach((ev) => {
      const yr = getEventYear(ev);
      if (yr) years.add(yr);
    });
    return Array.from(years).sort();
  }, [eventsData]);

  const overallStats = useMemo(() => {
    let totalChapters = 0;
    let watchedTotal = 0;
    let completedEquivalentTotal = 0;

    eventsData.forEach((ev) => {
      const chCount = ev.chapters?.length || 0;
      totalChapters += chCount;
      const prog = getEventProgress?.(ev);
      if (prog && typeof prog.watchedCount === "number") {
        watchedTotal += prog.watchedCount;
        completedEquivalentTotal +=
          typeof prog.completedEquivalent === "number"
            ? prog.completedEquivalent
            : prog.watchedCount;
      }
    });

    const percent =
      totalChapters > 0
        ? ((completedEquivalentTotal / totalChapters) * 100).toFixed(1)
        : "0.0";
    return { percent, watchedTotal, totalChapters };
  }, [eventsData, getEventProgress]);

  const filteredEvents = useMemo(() => {
    const q = search.trim().toLowerCase();

    const list = eventsData.filter((ev) => {
      const matchUnit =
        selectedUnits.length === 0 || selectedUnits.includes(ev.unit);
      const matchYear =
        selectedYear === "all" || getEventYear(ev) === selectedYear;
      const matchSearch =
        !q ||
        (ev.title || "").toLowerCase().includes(q) ||
        (ev.jpTitle || "").toLowerCase().includes(q) ||
        (ev.number || "").toLowerCase().includes(q);

      const type = (ev.type || "").toLowerCase();
      const prog = getEventProgress?.(ev) || { percent: 0 };

      let matchStoryType = true;
      if (selectedStoryTypes.length > 0) {
        matchStoryType = selectedStoryTypes.some((f) => {
          if (f === "key") return Boolean(ev.keyStory) || type === "key";
          if (f === "main") return type === "main";
          if (f === "mixed") return ev.unit === "mixed" || type === "mixed";
          if (f === "event") return type === "event";
          return true;
        });
      }

      const matchUnread = !onlyUnread || prog.percent < 100;

      return (
        matchUnit &&
        matchYear &&
        matchSearch &&
        matchStoryType &&
        matchUnread
      );
    });

    return sortOrder === "desc" ? [...list].reverse() : list;
  }, [
    eventsData,
    selectedUnits,
    selectedYear,
    search,
    selectedStoryTypes,
    onlyUnread,
    sortOrder,
    getEventProgress,
  ]);

  const activeEvent = useMemo(
    () =>
      filteredEvents.find((ev) => ev.id === activeId) ||
      filteredEvents[0] ||
      null,
    [filteredEvents, activeId]
  );

  useEffect(() => {
    if (activeEvent && activeEvent.id !== activeId) {
      setActiveId(activeEvent.id);
    }
  }, [activeEvent, activeId]);

  useEffect(() => {
    const unitKey =
      selectedUnits.length === 1
        ? selectedUnits[0]
        : activeEvent?.unit || "all";
    setDynamicAccent((UNITS[unitKey] || UNITS.all).color);
  }, [selectedUnits, activeEvent]);

  useEffect(() => {
    if (!activeEvent) {
      lastPlayedKeyRef.current = null;
      stopBgm();
      return;
    }

    const bgmKey = `${activeEvent.id}::${activeEvent.bgm || ""}`;
    if (lastPlayedKeyRef.current === bgmKey) return;
    lastPlayedKeyRef.current = bgmKey;

    playEventBgm(
      activeEvent.bgm,
      activeEvent.bgmTitle || activeEvent.title,
      activeEvent.id
    );
  }, [activeEvent, playEventBgm, stopBgm]);

  useEffect(() => {
    return () => {
      lastPlayedKeyRef.current = null;
    };
  }, []);

  const activeProgress = activeEvent
    ? getEventProgress?.(activeEvent) || { watchedChapters: {}, percent: 0 }
    : { watchedChapters: {}, percent: 0 };

  const handleToggleStoryType = (typeId) => {
    setSelectedStoryTypes((prev) =>
      prev.includes(typeId)
        ? prev.filter((item) => item !== typeId)
        : [...prev, typeId]
    );
  };

  const handleToggleUnit = (unitKey) => {
    if (unitKey === "all") {
      onUnitsChange([]);
      return;
    }
    const next = selectedUnits.includes(unitKey)
      ? selectedUnits.filter((u) => u !== unitKey)
      : [...selectedUnits, unitKey];
    onUnitsChange(next);
  };

  const handleResetAllFilters = () => {
    setSearch("");
    setSelectedYear("all");
    setSelectedStoryTypes([]);
    setOnlyUnread(false);
    onUnitsChange([]);
  };

  const desktopStoryFilter = useMemo(() => {
    if (selectedStoryTypes.length === 1 && !onlyUnread) {
      return selectedStoryTypes[0];
    }
    if (selectedStoryTypes.length === 0 && onlyUnread) {
      return "unread";
    }
    return "all";
  }, [selectedStoryTypes, onlyUnread]);

  const handleDesktopStoryFilterChange = (filterId) => {
    if (filterId === "all") {
      setSelectedStoryTypes([]);
      setOnlyUnread(false);
    } else if (filterId === "unread") {
      setSelectedStoryTypes([]);
      setOnlyUnread(true);
    } else {
      setSelectedStoryTypes([filterId]);
      setOnlyUnread(false);
    }
  };

  const handleSelectEvent = (ev) => {
    setActiveId(ev.id);
    lastPlayedKeyRef.current = `${ev.id}::${ev.bgm || ""}`;
    playEventBgm(ev.bgm, ev.bgmTitle || ev.title, ev.id);
  };

  const handleOpenMobileEventModal = (ev) => {
    handleSelectEvent(ev);
    setInfoModalOpen(true);
  };

  const handleOpenReader = (ev) => {
    if (!ev) return;
    stopBgm();
    navigate(`/event/${ev.id}`);
  };

  const handleOpenSideStories = () => {
    stopBgm();
    const miku = characters.find((c) => c.id === "miku") || characters[0];
    if (miku?.voiceUrl) playVoice(miku.voiceUrl);
    navigate("/side-stories", {
      state: { autoPlayedMiku: Boolean(miku?.voiceUrl) },
    });
  };

  // Thông số vòng tròn tiến độ cho mobile
  const progressValue = Math.max(0, Math.min(100, Number(overallStats.percent) || 0));
  const ringRadius = 15;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - progressValue / 100);

  return (
    <div className="select-none">
      <MobileStoryTabs activeTab="events" />

      {/* ===== GIAO DIỆN MOBILE (< lg) ===== */}
      <div className="lg:hidden space-y-3">
        {/* Hàng chip lọc theo năm */}
        <div className="flex items-center gap-1.5 overflow-x-auto unit-scrollbar pb-0.5">
          <button
            type="button"
            onClick={() => setSelectedYear("all")}
            className={`shrink-0 px-3.5 py-1 rounded-full text-xs font-extrabold border transition ${
              selectedYear === "all"
                ? "bg-accent text-white border-accent"
                : "bg-surface text-[var(--text)] border-border hover:border-accent"
            }`}
          >
            Tất cả
          </button>

          {availableYears.map((yr) => (
            <button
              key={yr}
              type="button"
              onClick={() => setSelectedYear(yr)}
              className={`shrink-0 px-3.5 py-1 rounded-full text-xs font-extrabold border transition ${
                selectedYear === yr
                  ? "bg-accent text-white border-accent"
                  : "bg-surface text-[var(--text)] border-border hover:border-accent"
              }`}
            >
              {yr}
            </button>
          ))}
        </div>

        {/* Hàng Tìm kiếm + Lọc (Loại & Nhóm) + Sắp xếp + Vòng tròn Tiến độ */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1 min-w-0">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted">
              <svg
                className="w-3.5 h-3.5"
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
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm tên event..."
              className="w-full pl-8 pr-7 py-2 rounded-xl text-xs font-medium bg-surface border-[1.5px] border-border text-[var(--text)] placeholder:text-muted focus:outline-none focus:border-accent transition"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-muted"
                aria-label="Xóa tìm kiếm"
              >
                ✕
              </button>
            )}
          </div>

          <MobileFilterDropdown
            isOpen={mobileFilterOpen}
            onToggleOpen={() => {
              setMobileStatsOpen(false);
              setMobileFilterOpen((prev) => !prev);
            }}
            onClose={() => setMobileFilterOpen(false)}
            selectedStoryTypes={selectedStoryTypes}
            onToggleStoryType={handleToggleStoryType}
            onlyUnread={onlyUnread}
            onToggleUnread={() => setOnlyUnread((prev) => !prev)}
            selectedUnits={selectedUnits}
            onToggleUnit={handleToggleUnit}
            onResetFilters={() => {
              setSelectedStoryTypes([]);
              setOnlyUnread(false);
              onUnitsChange([]);
            }}
          />

          <button
            type="button"
            onClick={() =>
              setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"))
            }
            aria-label="Đổi thứ tự sắp xếp"
            title={sortOrder === "asc" ? "Thứ tự phát hành" : "Mới nhất"}
            className="w-9 h-9 rounded-xl border-[1.5px] border-border bg-surface text-[var(--text)] flex items-center justify-center text-xs font-black shrink-0"
          >
            {sortOrder === "asc" ? "▼" : "▲"}
          </button>

          {/* Vòng tròn hiển thị tiến độ (bấm để xem chi tiết như bản máy tính) */}
          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() => {
                setMobileFilterOpen(false);
                setMobileStatsOpen((prev) => !prev);
              }}
              aria-label={`Tỉ lệ hoàn thành ${overallStats.percent}%`}
              title={`Đã đọc ${overallStats.watchedTotal}/${overallStats.totalChapters} tập (${overallStats.percent}%)`}
              className="relative w-10 h-10 rounded-full bg-surface flex items-center justify-center shadow-xs transition active:scale-95"
            >
              <svg
                viewBox="0 0 36 36"
                className="w-full h-full -rotate-90"
              >
                <circle
                  cx="18"
                  cy="18"
                  r={ringRadius}
                  fill="none"
                  stroke="var(--border)"
                  strokeWidth="3"
                />
                <circle
                  cx="18"
                  cy="18"
                  r={ringRadius}
                  fill="none"
                  stroke="var(--accent)"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  className="transition-all duration-300"
                />
              </svg>
              <span className="absolute text-[9.5px] font-black tabular-nums tracking-tight text-[var(--text)]">
                {Math.round(progressValue)}%
              </span>
            </button>

            {mobileStatsOpen && (
              <>
                <div
                  className="fixed inset-0 z-30"
                  onClick={() => setMobileStatsOpen(false)}
                />
                <div
                  className="absolute right-0 mt-2 px-3.5 py-2.5 rounded-2xl text-white flex items-center gap-3 border border-white/15 shadow-2xl z-40 whitespace-nowrap"
                  style={{ backgroundColor: "var(--stage-hud-bg)" }}
                >
                  <div className="leading-tight">
                    <div className="text-[10px] text-white/75 font-semibold tracking-wide">
                      Tỉ lệ hoàn thành
                    </div>
                    <div className="text-lg font-black tracking-tight tabular-nums">
                      {overallStats.percent}%
                    </div>
                  </div>
                  <div className="h-8 w-[1px] bg-white/15" />
                  <div className="text-xs text-white/85 font-semibold leading-snug">
                    <div>{filteredEvents.length} truyện</div>
                    <div className="text-[11px] text-teal-300 tabular-nums">
                      {overallStats.watchedTotal}/{overallStats.totalChapters} tập
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Danh sách Banner dọc trên điện thoại */}
        {filteredEvents.length === 0 ? (
          <div className="py-14 px-5 rounded-2xl text-center bg-surface border-[1.5px] border-dashed border-border">
            <p className="font-bold text-sm mb-1">
              Không tìm thấy truyện phù hợp
            </p>
            <p className="text-xs text-muted mb-4">
              Thử đổi từ khóa, chọn lại năm hoặc bỏ bớt bộ lọc nhé.
            </p>
            <button
              type="button"
              onClick={handleResetAllFilters}
              className="px-4 py-2 rounded-full text-xs font-bold bg-accent text-white"
            >
              Đặt lại bộ lọc
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {filteredEvents.map((ev) => {
              const uInfo = UNITS[ev.unit] || UNITS.all;
              const badge = getStoryBadge(ev, uInfo.color);
              const prog = getEventProgress?.(ev) || { percent: 0 };
              const isDone = prog.percent >= 100;

              return (
                <button
                  key={ev.id}
                  type="button"
                  data-bgm-ignore-unlock="true"
                  onClick={() => handleOpenMobileEventModal(ev)}
                  className="relative w-full text-left rounded-2xl overflow-visible active:scale-[0.99] transition"
                >
                  <div className="relative w-full aspect-[5/2] rounded-2xl overflow-hidden border-2 border-border bg-surface shadow-sm">
                    <img
                      src={resolveImageUrl(ev.banner)}
                      alt={ev.title}
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />

                    <div
                      className="sekai-ribbon absolute top-0 left-0 pl-2.5 pr-4 py-0.5 text-[10px] font-extrabold text-white tracking-wide shadow"
                      style={{ backgroundColor: badge.bg }}
                    >
                      {badge.text}
                    </div>

                    <div className="absolute inset-x-0 bottom-0 px-3 pb-2 pt-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-white drop-shadow line-clamp-1">
                          {ev.title}
                        </span>
                        <span className="text-[10.5px] font-bold text-teal-200 shrink-0 tabular-nums">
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
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* ===== GIAO DIỆN DESKTOP (>= lg) ===== */}
      <section className="hidden lg:flex sekai-stage flex-col">
        <HomeToolbar
          search={search}
          onSearchChange={setSearch}
          onOpenSideStories={handleOpenSideStories}
          overallStats={overallStats}
          filteredCount={filteredEvents.length}
          storyFilter={desktopStoryFilter}
          onStoryFilterChange={handleDesktopStoryFilterChange}
          sortOrder={sortOrder}
          onToggleSortOrder={() =>
            setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"))
          }
        />

        {filteredEvents.length === 0 ? (
          <div className="py-16 px-6 flex items-center justify-center bg-surface-alt">
            <div className="rounded-2xl p-8 text-center max-w-sm bg-surface border-[1.5px] border-dashed border-border">
              <p className="font-bold text-base mb-1">
                Không tìm thấy truyện phù hợp
              </p>
              <p className="text-xs text-muted mb-4">
                Thử đổi từ khóa, chọn lại nhóm nhạc hoặc đặt lại bộ lọc nhé.
              </p>
              <button
                type="button"
                onClick={handleResetAllFilters}
                className="px-4 py-2 rounded-full text-xs font-bold bg-accent text-white"
              >
                Đặt lại bộ lọc
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-[360px_1fr] items-stretch">
            <StoryBannerList
              events={filteredEvents}
              activeEvent={activeEvent}
              selectedUnits={selectedUnits}
              filterKey={`${selectedUnits.join(",")}|${selectedYear}|${selectedStoryTypes.join(",")}|${onlyUnread}|${sortOrder}|${search}`}
              getEventProgress={getEventProgress}
              onOpenUnitDrawer={() => setUnitDrawerOpen(true)}
              onSelectEvent={handleSelectEvent}
              onOpenReader={handleOpenReader}
            />
            <StoryShowcase
              event={activeEvent}
              progress={activeProgress}
              onOpenInfo={() => setInfoModalOpen(true)}
              onOpenReader={handleOpenReader}
            />
          </div>
        )}
      </section>

      <UnitFilterDrawer
        isOpen={unitDrawerOpen}
        selectedUnits={selectedUnits}
        onToggleUnit={handleToggleUnit}
        onClearUnits={() => onUnitsChange([])}
        onClose={() => setUnitDrawerOpen(false)}
      />

      <StoryInfoModal
        isOpen={infoModalOpen}
        event={activeEvent}
        progress={activeProgress}
        onClose={() => setInfoModalOpen(false)}
        onOpenReader={handleOpenReader}
      />
    </div>
  );
}