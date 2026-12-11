import { useState, useEffect, useRef, useMemo } from "react";
import { resolveThumbUrl } from "../../utils/helpers";
import {
  getCachedFolder,
  fetchCloudinaryFolder,
  uploadToCloudinary,
} from "../../lib/cloudinary";

export default function CloudinaryImageField({
  label,
  value = "",
  onChange,
  folder = "web_sekai/cards",
  placeholder = "Dán link hoặc bấm Chọn ảnh...",
  dropdownAlign = "left",
  previewHeightClass = "h-20",
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [items, setItems] = useState(
    () => getCachedFolder(folder)?.items || []
  );
  const [nextCursor, setNextCursor] = useState(
    () => getCachedFolder(folder)?.nextCursor || null
  );
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState({ done: 0, total: 0 });
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const containerRef = useRef(null);
  const scrollBoxRef = useRef(null);
  const dropdownMoreRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen]);

  const loadImages = async ({ force = false, cursor = "" } = {}) => {
    setLoading(true);
    setError("");
    try {
      const data = await fetchCloudinaryFolder(folder, { force, cursor });
      setItems(data.items);
      setNextCursor(data.nextCursor);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Tự động tải thêm ảnh khi cuộn xuống gần đáy dropdown
  useEffect(() => {
    if (!isOpen || !nextCursor || search.trim()) return;
    const target = dropdownMoreRef.current;
    const root = scrollBoxRef.current;
    if (!target || !root) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !loading) {
          loadImages({ cursor: nextCursor });
        }
      },
      { root, rootMargin: "120px" }
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [isOpen, nextCursor, search, loading]);

  const handleToggleDropdown = () => {
    const nextOpen = !isOpen;
    setIsOpen(nextOpen);
    if (nextOpen) {
      setSearch("");
      loadImages();
    }
  };

  // Hỗ trợ chọn nhiều ảnh cùng lúc để upload thẳng vào thư mục tương ứng
  const handleQuickUpload = async (e) => {
    const files = Array.from(e.target.files || []).filter((f) =>
      f.type.startsWith("image/")
    );
    e.target.value = "";
    if (files.length === 0) return;

    setUploading(true);
    setError("");
    setUploadProgress({ done: 0, total: files.length });

    const uploadedItems = [];
    const errors = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      try {
        const uploaded = await uploadToCloudinary(file, folder);
        uploadedItems.push(uploaded);
      } catch (err) {
        errors.push(`${file.name}: ${err.message}`);
      }
      setUploadProgress({ done: i + 1, total: files.length });
    }

    if (uploadedItems.length > 0) {
      const cached = getCachedFolder(folder);
      if (cached) {
        setItems([...cached.items]);
      } else {
        setItems((prev) => [...uploadedItems.reverse(), ...prev]);
      }

      // Nếu chỉ up đúng 1 ảnh -> tự điền luôn vào ô và đóng dropdown
      if (files.length === 1 && uploadedItems.length === 1 && errors.length === 0) {
        onChange(uploadedItems[0].secure_url);
        setIsOpen(false);
      }
    }

    if (errors.length > 0) {
      setError(errors.join(" | "));
    }
    setUploading(false);
  };

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        (item.display_name || "").toLowerCase().includes(q) ||
        (item.public_id || "").toLowerCase().includes(q)
    );
  }, [items, search]);

  return (
    <div ref={containerRef} className="relative space-y-1.5">
      {label && (
        <label className="block text-[11px] font-bold text-muted">
          {label}
        </label>
      )}

      <div className="flex items-stretch gap-1.5">
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="flex-1 min-w-0 px-3 py-2 rounded-lg text-xs border border-border bg-surface outline-none focus:border-accent"
        />

        <button
          type="button"
          onClick={handleToggleDropdown}
          className={`shrink-0 px-3 py-2 rounded-lg text-xs font-extrabold border transition flex items-center gap-1.5 ${
            isOpen
              ? "bg-accent text-white border-accent"
              : "bg-surface border-border hover:border-accent hover:text-accent"
          }`}
          title={`Chọn ảnh từ thư mục ${folder}`}
        >
          <span>Chọn ảnh</span>
          <span className="text-[10px]">{isOpen ? "▲" : "▼"}</span>
        </button>
      </div>

      {isOpen && (
        <div
          className={`absolute top-full mt-1.5 z-50 w-[min(92vw,600px)] rounded-2xl bg-surface border-[1.5px] border-border shadow-2xl overflow-hidden ${
            dropdownAlign === "right" ? "right-0" : "left-0"
          }`}
        >
          <div className="p-2.5 border-b border-border bg-surface-alt flex items-center justify-between gap-2 flex-wrap">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Tìm trong ${folder.replace("web_sekai/", "")}...`}
              autoFocus
              className="flex-1 min-w-[140px] px-3 py-1.5 rounded-full text-xs border border-border bg-surface outline-none focus:border-accent"
            />

            <div className="flex items-center gap-1.5">
              <label
                className={`px-3 py-1.5 rounded-full text-[11px] font-extrabold bg-accent text-white cursor-pointer hover:brightness-105 transition ${
                  uploading ? "opacity-60 pointer-events-none" : ""
                }`}
                title={`Chọn 1 hoặc nhiều ảnh để upload vào ${folder}`}
              >
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  className="hidden"
                  disabled={uploading}
                  onChange={handleQuickUpload}
                />
                {uploading
                  ? `Đang tải (${uploadProgress.done}/${uploadProgress.total})...`
                  : "+ Upload"}
              </label>

              <button
                type="button"
                disabled={loading}
                onClick={() => loadImages({ force: true })}
                className="px-2.5 py-1.5 rounded-full text-[11px] font-bold border border-border bg-surface hover:border-accent disabled:opacity-50 transition"
              >
                {loading ? "Đang tải..." : "Tải lại"}
              </button>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="w-7 h-7 rounded-full border border-border bg-surface hover:border-rose-500 hover:text-rose-500 text-xs font-bold flex items-center justify-center transition"
              >
                ✕
              </button>
            </div>
          </div>

          <div
            ref={scrollBoxRef}
            className="p-2.5 max-h-[320px] overflow-y-auto unit-scrollbar"
          >
            {error && (
              <div className="mb-2.5 text-center py-2 text-xs font-semibold text-rose-500 bg-rose-500/10 rounded-xl px-3">
                {error}
              </div>
            )}

            {loading && items.length === 0 ? (
              <div className="text-center py-10 text-xs font-semibold text-muted">
                Đang tải ảnh từ {folder}...
              </div>
            ) : filteredItems.length === 0 ? (
              <div className="text-center py-8 text-xs text-muted">
                Không có ảnh nào phù hợp trong {folder}.
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {filteredItems.map((item) => {
                    const isSelected = value.trim() === item.secure_url;
                    return (
                      <button
                        key={item.public_id}
                        type="button"
                        onClick={() => {
                          onChange(item.secure_url);
                          setIsOpen(false);
                        }}
                        title={item.display_name}
                        className={`group rounded-xl border p-1.5 text-left transition flex flex-col gap-1 bg-surface-alt ${
                          isSelected
                            ? "border-accent ring-2 ring-accent/40 bg-accent-soft"
                            : "border-border hover:border-accent"
                        }`}
                      >
                        <div className="w-full aspect-[16/10] rounded-lg overflow-hidden bg-slate-900/10 dark:bg-slate-900 flex items-center justify-center p-0.5">
                          <img
                            src={resolveThumbUrl(item.secure_url, 320)}
                            alt={item.display_name}
                            loading="lazy"
                            decoding="async"
                            className="w-full h-full object-contain group-hover:scale-105 transition-transform"
                          />
                        </div>
                        <span className="text-[10.5px] font-bold truncate w-full px-0.5">
                          {item.display_name}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {nextCursor && (
                  <div ref={dropdownMoreRef} className="mt-3 text-center">
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => loadImages({ cursor: nextCursor })}
                      className="px-4 py-1.5 rounded-full text-[11px] font-bold border border-border bg-surface-alt hover:border-accent transition"
                    >
                      {loading ? "Đang tải..." : "Tải thêm ảnh"}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {value && (
        <div className="inline-flex rounded-lg border border-border bg-slate-900/10 dark:bg-slate-900 overflow-hidden p-1">
          <img
            src={resolveThumbUrl(value, 320)}
            alt={label || "Preview"}
            className={`${previewHeightClass} max-w-full object-contain rounded`}
          />
        </div>
      )}
    </div>
  );
}