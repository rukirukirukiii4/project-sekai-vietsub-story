import CloudinaryImageField from "../CloudinaryImageField";

export default function StoryCardsEditor({
  cards,
  onAddCard,
  onUpdateCard,
  onRemoveCard,
}) {
  return (
    <section className="bg-surface border-[1.5px] border-border rounded-2xl p-4 md:p-5 sekai-shadow space-y-3">
      <div className="flex items-center justify-between gap-2 flex-wrap border-b border-border pb-3">
        <div>
          <h2 className="text-base font-extrabold">
            3. Danh sách Thẻ / Cards ({cards.length} thẻ)
          </h2>
          <p className="text-xs text-muted">Tối thiểu 1 thẻ.</p>
        </div>
        <button
          type="button"
          onClick={onAddCard}
          className="px-4 py-2 rounded-full text-xs font-extrabold bg-accent text-white hover:brightness-105 transition"
        >
          + Thêm Thẻ (Card)
        </button>
      </div>

      <div className="space-y-3.5">
        {cards.map((card, idx) => (
          <div
            key={idx}
            className="p-3.5 rounded-xl bg-surface-alt border-[1.5px] border-border space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-accent-soft text-accent">
                Thẻ #{idx + 1}
              </span>
              <button
                type="button"
                disabled={cards.length <= 1}
                onClick={() => onRemoveCard(idx)}
                className="px-3 py-1 rounded-lg text-xs font-bold border border-rose-500/30 text-rose-500 hover:bg-rose-500 hover:text-white disabled:opacity-35 disabled:cursor-not-allowed transition"
              >
                Xóa thẻ
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input
                type="text"
                list="sekai-character-names"
                value={card.character}
                onChange={(e) =>
                  onUpdateCard(idx, "character", e.target.value)
                }
                placeholder="Nhân vật (ví dụ: Asahina Mafuyu)"
                className="w-full px-3 py-2 rounded-lg text-xs border border-border bg-surface outline-none focus:border-accent"
              />
              <input
                type="text"
                value={card.title}
                onChange={(e) => onUpdateCard(idx, "title", e.target.value)}
                placeholder="Tên thẻ..."
                className="w-full px-3 py-2 rounded-lg text-xs border border-border bg-surface outline-none focus:border-accent"
              />
              <select
                value={card.rarity}
                onChange={(e) =>
                  onUpdateCard(idx, "rarity", Number(e.target.value))
                }
                className="w-full px-3 py-2 rounded-lg text-xs font-bold border border-border bg-surface outline-none focus:border-accent"
              >
                <option value={4}>★★★★ (4 sao)</option>
                <option value={3}>★★★ (3 sao)</option>
                <option value={2}>★★ (2 sao)</option>
                <option value={1}>★ (1 sao)</option>
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <CloudinaryImageField
                label="Ảnh chưa thức tỉnh (untrained)"
                folder="web_sekai/cards"
                value={card.untrained}
                onChange={(url) => onUpdateCard(idx, "untrained", url)}
                placeholder="Dán link hoặc bấm Chọn ảnh..."
                dropdownAlign="left"
                previewHeightClass="h-20"
              />

              <CloudinaryImageField
                label="Ảnh đã thức tỉnh (trained - bỏ trống nếu 2★)"
                folder="web_sekai/cards"
                value={card.trained}
                onChange={(url) => onUpdateCard(idx, "trained", url)}
                placeholder="Dán link hoặc bấm Chọn ảnh..."
                dropdownAlign="right"
                previewHeightClass="h-20"
              />

              <input
                type="text"
                value={card.sideStory1}
                onChange={(e) =>
                  onUpdateCard(idx, "sideStory1", e.target.value)
                }
                placeholder="Link Side Story 1 (tùy chọn)"
                className="w-full px-3 py-2 rounded-lg text-xs border border-border bg-surface outline-none focus:border-accent"
              />
              <input
                type="text"
                value={card.sideStory2}
                onChange={(e) =>
                  onUpdateCard(idx, "sideStory2", e.target.value)
                }
                placeholder="Link Side Story 2 (tùy chọn)"
                className="w-full px-3 py-2 rounded-lg text-xs border border-border bg-surface outline-none focus:border-accent"
              />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}