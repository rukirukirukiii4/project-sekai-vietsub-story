import { UNITS } from "../../constants/units";
import { resolveImageUrl } from "../../utils/helpers";

export default function UnitFilterDrawer({
  isOpen,
  selectedUnit,
  onSelectUnit,
  onClose,
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex">
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />
      <aside className="relative z-10 w-[290px] max-w-[85vw] h-full bg-[var(--surface)] border-r border-[var(--border)] p-4 flex flex-col shadow-2xl">
        <div className="flex items-center justify-between pb-3 mb-3 border-b border-[var(--border)]">
          <div>
            <h2 className="font-extrabold text-base">Chọn nhóm nhạc</h2>
            <p className="text-xs text-muted">Lọc truyện theo Unit</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[var(--surface-alt)] border border-[var(--border)] flex items-center justify-center font-bold hover:border-accent"
          >
            ✕
          </button>
        </div>

        <div className="flex flex-col gap-2 overflow-y-auto unit-scrollbar pr-1">
          {Object.entries(UNITS).map(([key, unit]) => {
            const isSelected = selectedUnit === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => {
                  onSelectUnit(key);
                  onClose();
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl border-[1.5px] transition text-left ${
                  isSelected
                    ? "border-accent bg-[var(--accent-soft)] shadow-sm"
                    : "border-[var(--border)] bg-[var(--surface-alt)] hover:border-accent/60"
                }`}
              >
                <span
                  className="w-3 h-8 rounded-full shrink-0"
                  style={{ backgroundColor: unit.color }}
                />
                <div className="flex-1 min-w-0">
                  {unit.logo ? (
                    <div className="inline-flex bg-white/95 px-2 py-1 rounded-md">
                      <img
                        src={resolveImageUrl(unit.logo)}
                        alt={unit.name}
                        className="h-5 w-auto max-w-[130px] object-contain"
                      />
                    </div>
                  ) : (
                    <span className="font-extrabold text-sm">{unit.name}</span>
                  )}
                </div>
                {isSelected && (
                  <span className="text-xs font-black text-accent">✓</span>
                )}
              </button>
            );
          })}
        </div>
      </aside>
    </div>
  );
}