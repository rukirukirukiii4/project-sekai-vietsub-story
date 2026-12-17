import { UNITS } from "../../constants/units";
import { getStoryBadge } from "../../constants/storyFilters";
import { resolveImageUrl } from "../../utils/helpers";

export default function StoryInfoModal({
  isOpen,
  event,
  progress,
  onClose,
  onOpenReader,
}) {
  if (!isOpen || !event) return null;

  const unitInfo = UNITS[event.unit] || UNITS.all;
  const badge = getStoryBadge(event, unitInfo.color);
  const percent = progress?.percent ?? 0;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />

      <div className="relative z-10 w-full max-w-lg rounded-t-3xl sm:rounded-2xl bg-surface border border-border shadow-2xl overflow-hidden sekai-fade-up max-h-[90vh] flex flex-col">
        {/* Phần ảnh bìa + thông tin trên cùng */}
        <div className="relative h-52 sm:h-56 shrink-0 bg-slate-900">
          <img
            src={resolveImageUrl(event.bgImage || event.banner)}
            alt={event.title}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-black/20" />

          {/* Hàng badge trên cùng bên trái + nút đóng bên phải */}
          <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 flex-wrap">
              {unitInfo.logo ? (
                <span className="bg-white/95 px-2 py-0.5 rounded-lg inline-flex items-center shadow">
                  <img
                    src={resolveImageUrl(unitInfo.logo)}
                    alt={unitInfo.name}
                    className="h-4 w-auto max-w-[90px] object-contain"
                  />
                </span>
              ) : (
                <span
                  className="px-2.5 py-0.5 rounded-md text-[10px] font-extrabold text-white shadow"
                  style={{ backgroundColor: unitInfo.color }}
                >
                  {event.unit === "mixed" ? "Mixed Event" : unitInfo.name}
                </span>
              )}

              <span
                className="px-2.5 py-0.5 rounded-md text-[10px] font-extrabold text-white shadow"
                style={{ backgroundColor: badge.bg }}
              >
                {badge.text}
              </span>

              {event.date && (
                <span className="px-2.5 py-0.5 rounded-md text-[10px] font-bold text-white bg-slate-900/75 backdrop-blur-sm">
                  {event.date}
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng"
              className="w-8 h-8 rounded-full bg-white/90 text-slate-900 font-black flex items-center justify-center shadow hover:bg-white transition shrink-0"
            >
              ✕
            </button>
          </div>

          {/* Logo Event + Tên truyện + Số tập/thẻ/tiến độ */}
          <div className="absolute bottom-3 left-4 right-4 text-white space-y-1">
            {event.logo && (
              <img
                src={resolveImageUrl(event.logo)}
                alt={event.title}
                className="h-12 sm:h-14 w-auto max-w-[230px] object-contain object-left drop-shadow-[0_2px_8px_rgba(0,0,0,0.85)]"
              />
            )}
            <h3 className="font-black text-base sm:text-lg leading-snug">
              {event.title}
            </h3>
            {event.jpTitle && (
              <p className="text-[11px] sm:text-xs text-white/80 font-medium">
                {event.jpTitle}
              </p>
            )}
            <div className="flex items-center gap-3 text-[11px] font-bold text-white/90 pt-0.5">
              <span>{event.chapters?.length || 0} tập</span>
              <span>•</span>
              <span>{event.cards?.length || 0} thẻ</span>
              <span>•</span>
              <span className="text-teal-300">Tiến độ: {percent}%</span>
            </div>
          </div>
        </div>

        {/* Nội dung tóm tắt + danh sách thẻ */}
        <div className="p-4 sm:p-5 overflow-y-auto unit-scrollbar space-y-4">
          {event.summary && (
            <div>
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-muted mb-1.5">
                Tóm tắt nội dung
              </h4>
              <p className="text-xs sm:text-sm leading-relaxed text-[var(--text)]">
                {event.summary}
              </p>
            </div>
          )}

          {event.cards && event.cards.length > 0 && (
            <div>
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-muted mb-2">
                Thẻ Event ({event.cards.length})
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {event.cards.map((card, i) => (
                  <div
                    key={i}
                    className="p-2 rounded-xl bg-surface-alt border border-border text-xs"
                  >
                    <div className="font-bold truncate">{card.character}</div>
                    <div className="text-[10.5px] text-muted truncate">
                      {"★".repeat(card.rarity || 3)} {card.title}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Nút Đọc ngay dưới đáy */}
        <div className="p-4 pt-2 border-t border-border bg-surface flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="hidden sm:inline-flex px-4 py-2.5 rounded-full text-xs font-bold border border-border bg-surface-alt"
          >
            Đóng
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenReader(event);
            }}
            className="sekai-confirm-btn flex-1 py-3 rounded-full text-sm font-black text-center"
          >
            Đọc ngay ›
          </button>
        </div>
      </div>
    </div>
  );
}