import { UNITS } from "../../constants/units";
import { resolveImageUrl } from "../../utils/helpers";

const TYPE_OPTIONS = [
  { id: "key", label: "✦ Key Story" },
  { id: "main", label: "Main Story" },
  { id: "event", label: "Event Story" },
  { id: "mixed", label: "Mixed Event" },
];

const UNIT_ORDER = ["vs", "ln", "mmj", "vbs", "wxs", "n25"];

function CheckboxBox({ checked, accentColor }) {
  return (
    <span
      className={`w-4 h-4 rounded-[4px] border-[1.5px] flex items-center justify-center shrink-0 transition ${
        checked
          ? "text-white border-transparent"
          : "border-muted/60 bg-surface"
      }`}
      style={
        checked
          ? { backgroundColor: accentColor || "var(--accent)" }
          : undefined
      }
    >
      {checked && (
        <svg
          className="w-3 h-3"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M5 13l4 4L19 7"
          />
        </svg>
      )}
    </span>
  );
}

export default function MobileFilterDropdown({
  isOpen,
  onToggleOpen,
  onClose,
  selectedStoryTypes = [],
  onToggleStoryType,
  onlyUnread = false,
  onToggleUnread,
  selectedUnits = [],
  onToggleUnit,
  onResetFilters,
}) {
  const activeCount =
    selectedStoryTypes.length + (onlyUnread ? 1 : 0) + selectedUnits.length;

  return (
    <div className="relative shrink-0">
      <button
        type="button"
        onClick={onToggleOpen}
        aria-label="Mở bộ lọc truyện và nhóm"
        className={`relative w-9 h-9 rounded-xl border-[1.5px] flex items-center justify-center transition ${
          activeCount > 0 || isOpen
            ? "bg-accent text-white border-accent"
            : "bg-surface text-[var(--text)] border-border"
        }`}
      >
        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
          <path d="M3 5a1 1 0 0 1 1-1h16a1 1 0 0 1 .78 1.62L14 13.8V19a1 1 0 0 1-1.45.89l-2-1A1 1 0 0 1 10 18v-4.2L3.22 5.62A1 1 0 0 1 3 5z" />
        </svg>

        {activeCount > 0 && (
          <span className="absolute -top-1.5 -right-1.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#ff5588] text-white text-[9px] font-black flex items-center justify-center border border-surface tabular-nums">
            {activeCount}
          </span>
        )}
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-30" onClick={onClose} />

          <div className="absolute right-0 mt-2 w-[min(285px,calc(100vw-24px))] max-h-[72vh] overflow-y-auto unit-scrollbar rounded-2xl bg-surface border-[1.5px] border-border shadow-2xl p-3.5 z-40 space-y-3.5">
            {/* Phần 1: Loại truyện */}
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-xs font-black text-[var(--text)]">
                  Loại truyện
                </span>
                {activeCount > 0 && (
                  <button
                    type="button"
                    onClick={onResetFilters}
                    className="text-[11px] font-bold text-accent hover:underline"
                  >
                    Đặt lại
                  </button>
                )}
              </div>

              <div className="space-y-1">
                {TYPE_OPTIONS.map((opt) => {
                  const checked = selectedStoryTypes.includes(opt.id);
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onToggleStoryType(opt.id)}
                      className={`w-full flex items-center gap-2.5 px-2 py-1.5 rounded-lg text-left text-xs font-semibold transition ${
                        checked
                          ? "bg-accent-soft text-[var(--text)] font-bold"
                          : "text-muted hover:bg-surface-alt hover:text-[var(--text)]"
                      }`}
                    >
                      <CheckboxBox checked={checked} />
                      <span>{opt.label}</span>
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={onToggleUnread}
                  className={`w-full flex items-center gap-2.5 px-2 py-1.5 rounded-lg text-left text-xs font-semibold transition ${
                    onlyUnread
                      ? "bg-accent-soft text-[var(--text)] font-bold"
                      : "text-muted hover:bg-surface-alt hover:text-[var(--text)]"
                  }`}
                >
                  <CheckboxBox checked={onlyUnread} />
                  <span>Chưa đọc xong</span>
                </button>
              </div>
            </div>

            <div className="border-t border-border" />

            {/* Phần 2: Nhóm nhạc */}
            <div>
              <div className="text-xs font-black text-[var(--text)] mb-2">
                Nhóm
              </div>

              <div className="space-y-1.5">
                {UNIT_ORDER.map((unitKey) => {
                  const unit = UNITS[unitKey];
                  if (!unit) return null;
                  const checked = selectedUnits.includes(unitKey);

                  return (
                    <button
                      key={unitKey}
                      type="button"
                      onClick={() => onToggleUnit(unitKey)}
                      className={`w-full flex items-center gap-2.5 px-2 py-1.5 rounded-lg text-left transition ${
                        checked
                          ? "bg-surface-alt ring-1 ring-border"
                          : "hover:bg-surface-alt"
                      }`}
                    >
                      <CheckboxBox checked={checked} accentColor={unit.color} />

                      {unit.logo && (
                        <span className="shrink-0 dark:bg-white/95 dark:px-1.5 dark:py-0.5 dark:rounded">
                          <img
                            src={resolveImageUrl(unit.logo)}
                            alt={unit.name}
                            className="h-4 w-auto max-w-[74px] object-contain"
                          />
                        </span>
                      )}

                      <span
                        className="text-xs font-bold truncate"
                        style={{ color: unit.color }}
                      >
                        {unit.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}