import { useState, useEffect, useMemo, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { UNITS } from "../constants/units";
import { setDynamicAccent } from "../utils/helpers";
import { useAuth } from "../contexts/AuthContext";
import { useData } from "../contexts/DataContext";
import { useBgm } from "../contexts/BgmContext";
import HomeToolbar from "../components/home/HomeToolbar";
import StoryBannerList from "../components/home/StoryBannerList";
import StoryShowcase from "../components/home/StoryShowcase";
import UnitFilterDrawer from "../components/home/UnitFilterDrawer";
import StoryInfoModal from "../components/home/StoryInfoModal";

export default function HomePage({ selectedUnit, onUnitChange }) {
  const navigate = useNavigate();
  const { getEventProgress } = useAuth();
  const { events: eventsData, characters } = useData();
  const { playEventBgm, stopBgm, playVoice } = useBgm();

  const [search, setSearch] = useState("");
  const [storyFilter, setStoryFilter] = useState("all");
  const [sortOrder, setSortOrder] = useState("asc");
  const [activeId, setActiveId] = useState(eventsData[0]?.id || null);

  const [unitDrawerOpen, setUnitDrawerOpen] = useState(false);
  const [infoModalOpen, setInfoModalOpen] = useState(false);
  const lastPlayedKeyRef = useRef(null);

  const overallStats = useMemo(() => {
    let totalChapters = 0;
    let watchedTotal = 0;

    eventsData.forEach((ev) => {
      const chCount = ev.chapters?.length || 0;
      totalChapters += chCount;
      const prog = getEventProgress?.(ev);
      if (prog && typeof prog.watchedCount === "number") {
        watchedTotal += prog.watchedCount;
      }
    });

    const percent =
      totalChapters > 0
        ? ((watchedTotal / totalChapters) * 100).toFixed(1)
        : "0.0";
    return { percent, watchedTotal, totalChapters };
  }, [eventsData, getEventProgress]);

  const filteredEvents = useMemo(() => {
    const q = search.trim().toLowerCase();

    const list = eventsData.filter((ev) => {
      const matchUnit = selectedUnit === "all" || ev.unit === selectedUnit;
      const matchSearch =
        !q ||
        (ev.title || "").toLowerCase().includes(q) ||
        (ev.jpTitle || "").toLowerCase().includes(q) ||
        (ev.number || "").toLowerCase().includes(q);

      const type = (ev.type || "").toLowerCase();
      const prog = getEventProgress?.(ev) || { percent: 0 };

      let matchStoryType = true;
      if (storyFilter === "key") {
        matchStoryType = Boolean(ev.keyStory) || type === "key";
      } else if (storyFilter === "main") {
        matchStoryType = type === "main";
      } else if (storyFilter === "mixed") {
        matchStoryType = ev.unit === "mixed" || type === "mixed";
      } else if (storyFilter === "event") {
        matchStoryType = type === "event";
      } else if (storyFilter === "unread") {
        matchStoryType = prog.percent < 100;
      }

      return matchUnit && matchSearch && matchStoryType;
    });

    return sortOrder === "desc" ? [...list].reverse() : list;
  }, [eventsData, selectedUnit, search, storyFilter, sortOrder, getEventProgress]);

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
      selectedUnit !== "all" ? selectedUnit : activeEvent?.unit || "all";
    setDynamicAccent((UNITS[unitKey] || UNITS.all).color);
  }, [selectedUnit, activeEvent]);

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

  const handleSelectEvent = (ev) => {
    setActiveId(ev.id);
    lastPlayedKeyRef.current = `${ev.id}::${ev.bgm || ""}`;
    playEventBgm(ev.bgm, ev.bgmTitle || ev.title, ev.id);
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

  return (
    <section className="sekai-stage flex flex-col select-none">
      <HomeToolbar
        search={search}
        onSearchChange={setSearch}
        onOpenSideStories={handleOpenSideStories}
        overallStats={overallStats}
        filteredCount={filteredEvents.length}
        storyFilter={storyFilter}
        onStoryFilterChange={setStoryFilter}
        sortOrder={sortOrder}
        onToggleSortOrder={() =>
          setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"))
        }
      />

      {filteredEvents.length === 0 ? (
        <div className="py-16 px-6 flex items-center justify-center bg-[var(--surface-alt)]">
          <div className="rounded-2xl p-8 text-center max-w-sm bg-[var(--surface)] border-[1.5px] border-dashed border-[var(--border)]">
            <p className="font-bold text-base mb-1">
              Không tìm thấy truyện phù hợp
            </p>
            <p className="text-xs text-muted mb-4">
              Thử đổi từ khóa, chọn lại nhóm nhạc hoặc đặt lại bộ lọc nhé.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setStoryFilter("all");
                onUnitChange("all");
              }}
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
            selectedUnit={selectedUnit}
            filterKey={`${selectedUnit}|${storyFilter}|${sortOrder}|${search}`}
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

      <UnitFilterDrawer
        isOpen={unitDrawerOpen}
        selectedUnit={selectedUnit}
        onSelectUnit={onUnitChange}
        onClose={() => setUnitDrawerOpen(false)}
      />

      <StoryInfoModal
        isOpen={infoModalOpen}
        event={activeEvent}
        onClose={() => setInfoModalOpen(false)}
        onOpenReader={handleOpenReader}
      />
    </section>
  );
}