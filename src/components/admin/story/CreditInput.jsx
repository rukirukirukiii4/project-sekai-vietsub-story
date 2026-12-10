import { useState, useMemo } from "react";

export default function CreditInput({
  label,
  value = "",
  onChange,
  suggestions = [],
  placeholder = "",
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [highlightIdx, setHighlightIdx] = useState(-1);

  const filtered = useMemo(() => {
    const q = value.trim().toLowerCase();
    return suggestions.filter((name) => {
      const lower = name.toLowerCase();
      if (lower === q) return false; // Ẩn nếu đã nhập khớp hoàn toàn
      return !q || lower.includes(q);
    });
  }, [suggestions, value]);

  const showDropdown = isOpen && filtered.length > 0;

  const handleSelect = (name) => {
    onChange(name);
    setIsOpen(false);
    setHighlightIdx(-1);
  };

  const handleKeyDown = (e) => {
    if (!showDropdown) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlightIdx((prev) => (prev + 1) % filtered.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightIdx((prev) => (prev - 1 + filtered.length) % filtered.length);
    } else if (e.key === "Enter" && highlightIdx >= 0 && filtered[highlightIdx]) {
      e.preventDefault();
      handleSelect(filtered[highlightIdx]);
    } else if (e.key === "Escape") {
      setIsOpen(false);
      setHighlightIdx(-1);
    }
  };

  return (
    <div className="relative">
      {label && (
        <label className="block text-[10px] font-bold text-muted mb-0.5">
          {label}
        </label>
      )}
      <input
        type="text"
        value={value}
        onFocus={() => {
          setIsOpen(true);
          setHighlightIdx(-1);
        }}
        onBlur={() => {
          setIsOpen(false);
          setHighlightIdx(-1);
        }}
        onChange={(e) => {
          onChange(e.target.value);
          setIsOpen(true);
          setHighlightIdx(-1);
        }}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        autoComplete="off"
        className="w-full px-2.5 py-1.5 rounded-lg text-xs border border-border bg-surface outline-none focus:border-accent"
      />

      {showDropdown && (
        <div className="absolute left-0 right-0 top-full mt-1 z-40 rounded-xl bg-surface border-[1.5px] border-border shadow-xl max-h-40 overflow-y-auto unit-scrollbar py-1">
          {filtered.map((name, idx) => (
            <button
              key={name}
              type="button"
              // Ngăn onBlur đóng dropdown trước khi kịp nhận onClick chọn tên
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => handleSelect(name)}
              className={`w-full text-left px-3 py-1.5 text-xs font-semibold transition ${
                idx === highlightIdx
                  ? "bg-accent text-white"
                  : "hover:bg-accent-soft hover:text-accent"
              }`}
            >
              {name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}