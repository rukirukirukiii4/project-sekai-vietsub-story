import { extractYouTubeId, formatEpisodeTag } from "../../utils/helpers";

export default function ChapterList({
  eventId,
  chapters = [],
  playingKey,
  watchedChapters = {},
  chapterDetails = {},
  percent = 0,
  onSelectChapter,
}) {
  return (
    <section className="bg-surface border-[1.5px] border-border rounded-[14px] sekai-shadow overflow-hidden">
      {/* Header kèm Thanh tiến trình tổng của Story */}
      <div className="px-4 py-3 border-b-[1.5px] border-border bg-surface-alt space-y-2">
        <div className="flex items-center justify-between font-extrabold text-sm">
          <span>Danh sách Chapter ({chapters.length} tập)</span>
          <span
            className={`text-xs font-extrabold tabular-nums ${
              percent === 100 ? "text-emerald-500" : "text-accent"
            }`}
          >
            {percent}%
          </span>
        </div>

        <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${percent}%`,
              backgroundColor: percent === 100 ? "#10b981" : "var(--accent)",
            }}
          />
        </div>
      </div>

      {/* Danh sách tập */}
      <div className="p-3 flex flex-col gap-2">
        {chapters.map((ch, idx) => {
          const key = `${eventId}__ep_${idx}`;
          const isActive = playingKey === key;
          const detail = chapterDetails[idx];
          const isWatched = Boolean(detail?.completed ?? watchedChapters[idx]);
          const chPercent = isWatched ? 100 : detail?.percent || 0;
          const hasLink = !!extractYouTubeId(ch.youtube);

          let itemStyle =
            "border-border bg-surface hover:border-accent hover:translate-x-0.5";
          if (isActive) {
            itemStyle = "border-accent bg-accent-soft";
          } else if (isWatched) {
            itemStyle =
              "border-border/70 bg-slate-100/80 dark:bg-slate-800/40 hover:border-accent/60";
          }

          return (
            <button
              key={key}
              type="button"
              onClick={() => onSelectChapter(idx)}
              className={`relative w-full text-left flex flex-col gap-1.5 px-3.5 py-2.5 rounded-[10px] border-[1.5px] overflow-hidden transition ${itemStyle}`}
            >
              <div className="flex items-center gap-3 w-full">
                <span
                  style={
                    isWatched && !isActive
                      ? { backgroundColor: "var(--accent-muted)" }
                      : undefined
                  }
                  className="text-xs font-extrabold px-2 py-1 rounded-[7px] bg-accent text-white min-w-[56px] text-center shrink-0 transition"
                >
                  {formatEpisodeTag(ch.ep, idx)}
                </span>

                <span
                  className={`flex-1 text-sm font-bold transition ${
                    isWatched && !isActive ? "text-muted" : ""
                  }`}
                >
                  {ch.title}
                </span>

                {!hasLink ? (
                  <span className="text-[11.5px] font-bold px-2 py-0.5 rounded-full bg-slate-400/20 text-muted whitespace-nowrap">
                    Sắp ra mắt
                  </span>
                ) : isWatched ? (
                  <span className="text-[11px] font-bold text-emerald-500 whitespace-nowrap tabular-nums">
                    100%
                  </span>
                ) : chPercent > 0 ? (
                  <span className="text-[11px] font-bold text-accent whitespace-nowrap tabular-nums">
                    {chPercent}%
                  </span>
                ) : null}
              </div>

              {hasLink && chPercent > 0 && chPercent < 100 && (
                <div className="w-full h-1 rounded-full bg-slate-200 dark:bg-slate-700/70 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${chPercent}%`,
                      backgroundColor: "var(--accent)",
                    }}
                  />
                </div>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}