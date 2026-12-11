import { useState, useEffect, useMemo, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { UNITS } from "../constants/units";
import { getStoryBadge } from "../constants/storyFilters";
import {
  setDynamicAccent,
  resolveImageUrl,
  formatEpisodeTag,
  extractYouTubeId,
} from "../utils/helpers";
import { useAuth } from "../contexts/AuthContext";
import { useData } from "../contexts/DataContext";
import { useBgm } from "../contexts/BgmContext";
import VideoPlayer from "../components/reader/VideoPlayer";
import ChapterList from "../components/reader/ChapterList";
import GachaCardItem from "../components/reader/GachaCardItem";

function getChapterCredits(ch, event) {
  const chCredits = ch?.credits || {};
  const hasChapterCredits = Object.values(chCredits).some(
    (v) => v && String(v).trim()
  );
  return hasChapterCredits ? chCredits : event?.credits || {};
}

export default function ReaderPage() {
  const { eventId } = useParams();
  const navigate = useNavigate();
  const { events, dataLoading } = useData();
  const { getEventProgress, markChapterWatched } = useAuth();
  const { stopBgm } = useBgm();

  const event = useMemo(
    () => events.find((e) => e.id === eventId) || null,
    [events, eventId]
  );

  const [playing, setPlaying] = useState(null);

  useEffect(() => {
    stopBgm();
  }, [stopBgm]);

  const unitInfo = event ? UNITS[event.unit] || UNITS.all : UNITS.all;

  useEffect(() => {
    if (unitInfo?.color) {
      setDynamicAccent(unitInfo.color);
    }
  }, [unitInfo?.color]);

  // Khởi tạo tập đầu tiên khi vào truyện hoặc đổi eventId
  useEffect(() => {
    if (!event || !event.chapters || event.chapters.length === 0) {
      setPlaying(null);
      return;
    }

    const firstChapter = event.chapters[0];
    const badgeInfo = getStoryBadge(event, unitInfo.color);

    setPlaying({
      key: `${event.id}__ep_0`,
      type: "chapter",
      epIndex: 0,
      badge: `${badgeInfo.text.toUpperCase()} • ${formatEpisodeTag(
        firstChapter.ep,
        0
      )}`,
      title: firstChapter.title || "Tập 1",
      youtube: firstChapter.youtube || "",
      credits: getChapterCredits(firstChapter, event),
      autoPlay: false,
    });
  }, [event?.id]);

  const handleSelectChapter = useCallback(
    (idx, autoPlay = true) => {
      if (!event?.chapters?.[idx]) return;
      const ch = event.chapters[idx];
      const badgeInfo = getStoryBadge(event, unitInfo.color);

      setPlaying({
        key: `${event.id}__ep_${idx}`,
        type: "chapter",
        epIndex: idx,
        badge: `${badgeInfo.text.toUpperCase()} • ${formatEpisodeTag(
          ch.ep,
          idx
        )}`,
        title: ch.title || `Tập ${idx + 1}`,
        youtube: ch.youtube || "",
        credits: getChapterCredits(ch, event),
        autoPlay,
      });
    },
    [event, unitInfo.color]
  );

  const handleSelectSideStory = useCallback(
    (cardIndex, part) => {
      if (!event?.cards?.[cardIndex]) return;
      const card = event.cards[cardIndex];
      const url = part === 1 ? card.sideStory1 : card.sideStory2;
      if (!extractYouTubeId(url)) return;

      setPlaying({
        key: `${event.id}__card_${cardIndex}_ss${part}`,
        type: "side_story",
        epIndex: null,
        badge: `SIDE STORY ${part} • ${card.character}`,
        title: `${card.character} - ${card.title}`,
        youtube: url,
        credits: null,
        autoPlay: true,
      });
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    [event]
  );

  const handleVideoPlay = useCallback(() => {
    if (!event || playing?.type !== "chapter") return;
    if (playing.epIndex !== null && playing.epIndex !== undefined) {
      markChapterWatched(event.id, playing.epIndex);
    }
  }, [event, playing, markChapterWatched]);

  // Tìm tập tiếp theo có video hợp lệ để tự động chuyển khi hết tập hiện tại
  const nextPlayableIndex = useMemo(() => {
    if (!event?.chapters || playing?.type !== "chapter") return -1;
    for (let i = playing.epIndex + 1; i < event.chapters.length; i += 1) {
      if (extractYouTubeId(event.chapters[i]?.youtube)) {
        return i;
      }
    }
    return -1;
  }, [event, playing]);

  const hasPrev =
    playing?.type === "chapter" &&
    playing.epIndex !== null &&
    playing.epIndex > 0;

  const hasNext =
    playing?.type === "chapter" &&
    playing.epIndex !== null &&
    playing.epIndex < (event?.chapters?.length || 0) - 1;

  if (!event && dataLoading) {
    return (
      <div className="py-16 text-center text-sm font-bold text-muted">
        Đang tải dữ liệu truyện...
      </div>
    );
  }

  if (!event) {
    return (
      <div className="max-w-md mx-auto my-12 p-8 rounded-2xl bg-surface border-[1.5px] border-dashed border-border text-center sekai-shadow space-y-4">
        <h1 className="text-lg font-black">Không tìm thấy Story này</h1>
        <p className="text-xs text-muted">
          Story bạn đang tìm không tồn tại hoặc đã bị xóa.
        </p>
        <button
          type="button"
          onClick={() => navigate("/")}
          className="px-5 py-2.5 rounded-full text-xs font-extrabold bg-accent text-white"
        >
          Quay lại trang chủ
        </button>
      </div>
    );
  }

  const progress = getEventProgress(event);
  const badge = getStoryBadge(event, unitInfo.color);
  const coverBg = resolveImageUrl(event.bgImage || event.banner);

  return (
    <div className="space-y-5">
      {/* Thanh thông tin đầu trang */}
      <section className="relative rounded-[16px] bg-surface border-[1.5px] border-border sekai-shadow overflow-hidden">
        {coverBg && (
          <div
            className="absolute inset-0 bg-cover bg-center opacity-20 pointer-events-none"
            style={{ backgroundImage: `url("${coverBg}")` }}
          />
        )}
        <div className="relative z-10 p-4 md:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-[var(--surface)] via-[var(--surface)]/92 to-[var(--surface)]/75">
          <div className="space-y-1.5 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => navigate("/")}
                className="px-3.5 py-1.5 rounded-full text-xs font-bold border-[1.5px] border-border bg-surface hover:border-accent hover:text-accent transition"
              >
                Quay lại
              </button>

              <span
                className="px-2.5 py-1 rounded-md text-[11px] font-extrabold text-white"
                style={{ backgroundColor: badge.bg }}
              >
                {badge.text}
              </span>

              {event.number && (
                <span className="text-xs font-bold text-muted">
                  {event.number}
                </span>
              )}
            </div>

            <h1 className="text-lg sm:text-2xl font-black leading-tight">
              {event.title}
            </h1>
            {event.jpTitle && (
              <p className="text-xs text-muted font-semibold">{event.jpTitle}</p>
            )}
          </div>

          {event.logo && (
            <img
              src={resolveImageUrl(event.logo)}
              alt={event.title}
              className="h-14 sm:h-16 w-auto max-w-[220px] object-contain shrink-0 self-start sm:self-center"
            />
          )}
        </div>
      </section>

      {/* Bố cục 2 cột: Video + Chapter bên trái | Thẻ Event bên phải */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-5 items-start">
        <div className="space-y-5 min-w-0">
          <VideoPlayer
            playing={playing}
            hasPrev={hasPrev}
            hasNext={hasNext}
            canAutoNext={nextPlayableIndex !== -1}
            onPrev={() => handleSelectChapter(playing.epIndex - 1, true)}
            onNext={() => handleSelectChapter(playing.epIndex + 1, true)}
            onAutoNext={() => {
              if (nextPlayableIndex !== -1) {
                handleSelectChapter(nextPlayableIndex, true);
              }
            }}
            onVideoPlay={handleVideoPlay}
          />

          <ChapterList
            eventId={event.id}
            chapters={event.chapters || []}
            playingKey={playing?.key || ""}
            watchedChapters={progress.watchedChapters}
            percent={progress.percent}
            onSelectChapter={(idx) => handleSelectChapter(idx, true)}
          />
        </div>

        <aside className="bg-surface border-[1.5px] border-border rounded-[14px] sekai-shadow overflow-hidden">
          <div className="px-4 py-3 border-b-[1.5px] border-border bg-surface-alt flex items-center justify-between">
            <h2 className="text-sm font-extrabold">Thẻ Event & Side Story</h2>
            <span className="text-xs font-bold text-muted">
              {event.cards?.length || 0} thẻ
            </span>
          </div>

          <div className="p-3 space-y-3">
            {!event.cards || event.cards.length === 0 ? (
              <p className="text-xs text-muted text-center py-6">
                Chưa có dữ liệu thẻ cho Story này.
              </p>
            ) : (
              event.cards.map((card, idx) => (
                <GachaCardItem
                  key={`${event.id}_card_${idx}`}
                  eventId={event.id}
                  card={card}
                  cardIndex={idx}
                  playingKey={playing?.key || ""}
                  onSelectSideStory={handleSelectSideStory}
                />
              ))
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}