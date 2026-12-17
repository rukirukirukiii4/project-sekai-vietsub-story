import { UNITS } from "../../constants/units";
import { resolveImageUrl } from "../../utils/helpers";

export default function UnitFilterDrawer({
  isOpen,
  selectedUnits = [],
  onToggleUnit,
  onClearUnits,
  onClose,
}) {
  if (!isOpen) return null;

  const isAllSelected = selectedUnits.length === 0;

  return (
    <div className="fixed inset-0 z-50 flex">
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />
      <aside className="relative z-10 w-[300px] max-w-[85vw] h-full bg-surface border-r border-border p-4 flex flex-col shadow-2xl">
        <div className="flex items-center justify-between pb-3 mb-3 border-b border-border">
          <div>
            <h2 className="font-extrabold text-base">Chọn nhóm nhạc</h2>
            <p className="text-xs text-muted">
              {isAllSelected
                ? "Đang hiển thị tất cả nhóm"
                : `Đã chọn ${selectedUnits.length} nhóm`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-surface-alt border border-border flex items-center justify-center font-bold hover:border-accent"
          >
            ✕
          </button>
        </div>

        <div className="flex-1 flex flex-col gap-2 overflow-y-auto unit-scrollbar pr-1">
          {Object.entries(UNITS).map(([key, unit]) => {
            const isSelected =
              key === "all" ? isAllSelected : selectedUnits.includes(key);

            return (
              <button
                key={key}
                type="button"
                onClick={() => {
                  if (key === "all") {
                    onClearUnits?.();
                    onClose();
                  } else {
                    onToggleUnit?.(key);
                  }
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl border-[1.5px] transition text-left ${
                  isSelected
                    ? "border-accent bg-accent-soft shadow-sm"
                    : "border-border bg-surface-alt hover:border-accent/60"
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
                    <span className="font-extrabold text-sm">
                      {key === "all" ? "Tất cả nhóm" : unit.name}
                    </span>
                  )}
                </div>

                {key !== "all" ? (
                  <span
                    className={`w-5 h-5 rounded-md border-[1.5px] flex items-center justify-center text-[11px] font-black shrink-0 ${
                      isSelected
                        ? "text-white border-transparent"
                        : "border-muted/50 bg-surface text-transparent"
                    }`}
                    style={
                      isSelected ? { backgroundColor: unit.color } : undefined
                    }
                  >
                    ✓
                  </span>
                ) : (
                  isSelected && (
                    <span className="text-xs font-black text-accent">✓</span>
                  )
                )}
              </button>
            );
          })}
        </div>

        <div className="pt-3 mt-3 border-t border-border flex items-center gap-2">
          {!isAllSelected && (
            <button
              type="button"
              onClick={onClearUnits}
              className="px-3.5 py-2 rounded-full text-xs font-bold border border-border bg-surface-alt hover:border-accent transition"
            >
              Xóa chọn
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2 rounded-full text-xs font-black bg-accent text-white hover:brightness-105 transition"
          >
            Áp dụng
          </button>
        </div>
      </aside>
    </div>
  );
}