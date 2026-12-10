import { UNITS } from "../../constants/units";
import { getStoryBadge } from "../../constants/storyFilters";
import { resolveImageUrl } from "../../utils/helpers";
import { useBgm } from "../../contexts/BgmContext";

export default function StoryShowcase({
  event,
  progress,
  onOpenInfo,
  onOpenReader,
}) {
  const {
    isBgmEnabled,
    volume,
    needsInteraction,
    toggleBgm,
    changeVolume,
  } = useBgm();

  if (!event) return null;

  const unitInfo = UNITS[event.unit] || UNITS.all;
  const badge = getStoryBadge(event, unitInfo.color);

  return (
    <div className="relative order-1 lg:order-2 w-full aspect-[16/9] min-h-[300px] lg:min-h-[460px] overflow-hidden bg-slate-900 flex flex-col justify-end p-5 md:p-7">
      <div
        key={event.id}
        className="sekai-stage-bg"
        style={{
          backgroundImage: `url("${resolveImageUrl(
            event.bgImage || event.banner
          )}")`,
        }}
      />
      <div className="sekai-showcase-scrim" />

      {/* Thanh điều khiển BGM tối giản ở góc trên phải (chỉ nút Loa + thanh Âm lượng) */}
      {event.bgm && (
        <div className="sekai-glass absolute top-3.5 right-3.5 z-20 px-2.5 py-1.5 rounded-full flex items-center gap-2 shadow-md">
          <button
            type="button"
            data-bgm-ignore-unlock="true"
            onClick={toggleBgm}
            className="w-6 h-6 rounded-full flex items-center justify-center text-[var(--text)] hover:text-accent transition"
            title={
              !isBgmEnabled
                ? "Bật nhạc nền"
                : needsInteraction
                ? "Bấm để phát nhạc nền"
                : "Tắt nhạc nền"
            }
            aria-label="Điều khiển nhạc nền"
          >
            {!isBgmEnabled ? (
              <svg
                className="w-4 h-4 text-muted"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M11 5L6 9H2v6h4l5 4V5zM22 9l-6 6M16 9l6 6"
                />
              </svg>
            ) : needsInteraction ? (
              <svg
                className="w-4 h-4 text-accent"
                fill="currentColor"
                viewBox="0 0 24 24"
              >
                <path d="M8 5v14l11-7z" />
              </svg>
            ) : (
              <svg
                className="w-4 h-4 text-accent"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M11 5L6 9H2v6h4l5 4V5z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15.54 8.46a5 5 0 010 7.07M19.07 4.93a10 10 0 010 14.14"
                />
              </svg>
            )}
          </button>

          {isBgmEnabled && !needsInteraction && (
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={volume}
              onChange={(e) => changeVolume(e.target.value)}
              className="w-16 sm:w-20 accent-[var(--accent)] cursor-pointer"
              title={`Âm lượng: ${Math.round(volume * 100)}%`}
            />
          )}
        </div>
      )}

      <div
        key={`info-${event.id}`}
        className="relative z-10 flex flex-col items-end text-right gap-2.5 sekai-fade-up"
      >
        <div className="w-full max-w-xl flex flex-col items-end">
          <div className="flex items-center justify-end gap-2 flex-wrap mb-2">
            {unitInfo.logo ? (
              <span className="bg-white/95 px-2.5 py-1 rounded-lg inline-flex items-center shadow">
                <img
                  src={resolveImageUrl(unitInfo.logo)}
                  alt={unitInfo.name}
                  className="h-5 w-auto max-w-[110px] object-contain"
                />
              </span>
            ) : (
              <span
                className="px-2.5 py-1 rounded-md text-[11px] font-extrabold text-white shadow"
                style={{ backgroundColor: unitInfo.color }}
              >
                {event.unit === "mixed" ? "Mixed Event" : unitInfo.name}
              </span>
            )}

            <span
              className="px-2.5 py-1 rounded-md text-[11px] font-extrabold text-white shadow"
              style={{ backgroundColor: badge.bg }}
            >
              {badge.icon} {badge.text}
            </span>

            {event.date && (
              <span className="px-2.5 py-1 rounded-md text-[11px] font-bold text-white/90 bg-black/55 backdrop-blur-sm">
                {event.date}
              </span>
            )}
          </div>

          {event.logo ? (
            <>
              <img
                src={resolveImageUrl(event.logo)}
                alt={event.title}
                className="sekai-event-logo max-h-[88px] sm:max-h-[115px] lg:max-h-[135px] max-w-[260px] sm:max-w-[360px] lg:max-w-[420px] w-auto object-contain object-right"
              />
              <p className="mt-1.5 text-sm sm:text-base font-extrabold text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.85)]">
                {event.title}
              </p>
            </>
          ) : (
            <h1 className="text-xl sm:text-3xl md:text-4xl font-black text-white drop-shadow-[0_3px_14px_rgba(0,0,0,0.8)] leading-tight">
              {event.title}
            </h1>
          )}

          {event.jpTitle && (
            <p className="text-xs sm:text-sm font-semibold text-white/85 drop-shadow mt-0.5">
              {event.jpTitle}
            </p>
          )}

          <div className="mt-1.5 flex items-center justify-end gap-2.5 text-xs font-bold text-white/90 drop-shadow">
            <span>📖 {event.chapters?.length || 0} tập</span>
            <span>•</span>
            <span>🃏 {event.cards?.length || 0} thẻ</span>
            <span>•</span>
            <span className="text-teal-300">Tiến độ: {progress.percent}%</span>
          </div>
        </div>

        <div className="flex items-center gap-3 mt-1">
          <button
            type="button"
            onClick={onOpenInfo}
            className="w-11 h-11 rounded-full bg-white/95 text-slate-800 font-black text-lg shadow-lg hover:scale-105 active:scale-95 transition flex items-center justify-center border-2 border-white"
            title="Xem tóm tắt và danh sách thẻ"
            aria-label="Thông tin truyện"
          >
            i
          </button>

          <button
            type="button"
            onClick={() => onOpenReader(event)}
            className="sekai-confirm-btn h-11 sm:h-12 px-8 sm:px-14 rounded-full font-black text-sm sm:text-base tracking-wide flex items-center gap-2"
          >
            <span>Đọc ngay</span>
            <span className="text-lg leading-none">›</span>
          </button>
        </div>
      </div>
    </div>
  );
}