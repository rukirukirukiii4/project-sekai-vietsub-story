import { resolveImageUrl } from "../../utils/helpers";

export default function StoryInfoModal({
  isOpen,
  event,
  onClose,
  onOpenReader,
}) {
  if (!isOpen || !event) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative z-10 w-full max-w-lg rounded-2xl bg-[var(--surface)] border border-[var(--border)] shadow-2xl overflow-hidden sekai-fade-up">
        <div className="relative h-44">
          <img
            src={resolveImageUrl(event.bgImage || event.banner)}
            alt={event.title}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
          <button
            type="button"
            onClick={onClose}
            className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/60 text-white font-bold flex items-center justify-center hover:bg-black/80"
          >
            ✕
          </button>
          <div className="absolute bottom-3 left-4 right-4 text-white">
            <div className="text-[11px] font-bold text-teal-300 mb-0.5">
              {event.number} {event.date ? `• ${event.date}` : ""}
            </div>
            <h3 className="font-black text-lg leading-snug">{event.title}</h3>
            {event.jpTitle && (
              <p className="text-xs text-white/80 font-medium mt-0.5">
                {event.jpTitle}
              </p>
            )}
          </div>
        </div>

        <div className="p-4 sm:p-5 max-h-[60vh] overflow-y-auto unit-scrollbar">
          {event.summary && (
            <div className="mb-4">
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-muted mb-1.5">
                Tóm tắt nội dung
              </h4>
              <p className="text-sm leading-relaxed text-[var(--text)]">
                {event.summary}
              </p>
            </div>
          )}

          {event.cards && event.cards.length > 0 && (
            <div className="mb-4">
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-muted mb-2">
                Thẻ xuất hiện ({event.cards.length})
              </h4>
              <div className="grid grid-cols-2 gap-2">
                {event.cards.map((card, i) => (
                  <div
                    key={i}
                    className="p-2 rounded-xl bg-[var(--surface-alt)] border border-[var(--border)] text-xs"
                  >
                    <div className="font-bold truncate">{card.character}</div>
                    <div className="text-[11px] text-muted truncate">
                      {"★".repeat(card.rarity || 3)} {card.title}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border)]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-full text-xs font-bold border border-[var(--border)] bg-[var(--surface-alt)]"
            >
              Đóng
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenReader(event);
              }}
              className="sekai-confirm-btn px-6 py-2 rounded-full text-xs font-black"
            >
              Đọc ngay ›
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}