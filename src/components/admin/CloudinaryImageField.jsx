import { useState, useEffect, useRef, useMemo } from "react";
import { supabase } from "../../lib/supabase";
import { resolveImageUrl } from "../../utils/helpers";

// Cache danh sách ảnh theo từng thư mục để mở nhiều thẻ liên tiếp không bị gọi API lại
const folderCache = {};

export default function CloudinaryImageField({
  label,
  value = "",
  onChange,
  folder = "web_sekai/cards",
  placeholder = "Dán link hoặc bấm Chọn ảnh...",
  dropdownAlign = "left", // "left" | "right"
  previewHeightClass = "h-20",
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [items, setItems] = useState(() => folderCache[folder]?.items || []);
  const [nextCursor, setNextCursor] = useState(
    () => folderCache[folder]?.nextCursor || null
  );
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const containerRef = useRef(null);

  // Đóng dropdown khi click ra ngoài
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

  const loadFolderImages = async ({ force = false, cursor = "" } = {}) => {
    if (!force && !cursor && folderCache[folder]) {
      setItems(folderCache[folder].items);
      setNextCursor(folderCache[folder].nextCursor);
      return;
    }

    setLoading(true);
    setError("");
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const token = session?.access_token || "";

      let url = `/api/cloudinary-assets?folder=${encodeURIComponent(folder)}`;
      if (cursor) url += `&next_cursor=${encodeURIComponent(cursor)}`;

      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Không tải được ảnh từ Cloudinary.");
      }

      const incoming = data.resources || [];
      const updatedItems = cursor
        ? [...(folderCache[folder]?.items || []), ...incoming]
        : incoming;
      const updatedCursor = data.next_cursor || null;

      folderCache[folder] = {
        items: updatedItems,
        nextCursor: updatedCursor,
      };
      setItems(updatedItems);
      setNextCursor(updatedCursor);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleDropdown = () => {
    const nextOpen = !isOpen;
    setIsOpen(nextOpen);
    if (nextOpen) {
      setSearch("");
      loadFolderImages();
    }
  };

  // Upload nhanh 1 ảnh thẳng vào thư mục tương ứng ngay từ dropdown
  const handleQuickUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
    const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;
    if (!cloudName || !uploadPreset) {
      setError("Thiếu cấu hình Cloudinary trong .env!");
      return;
    }

    setUploading(true);
    setError("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("upload_preset", uploadPreset);
      fd.append("asset_folder", folder);

      const res = await fetch(
        `https://api.cloudinary.com/v1_1/${cloudName}/auto/upload`,
        { method: "POST", body: fd }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error?.message || "Upload thất bại.");

      const newItem = {
        asset_id: data.asset_id,
        public_id: data.public_id,
        display_name: data.display_name || data.original_filename || file.name,
        format: data.format,
        width: data.width,
        height: data.height,
        bytes: data.bytes,
        secure_url: data.secure_url,
        created_at: data.created_at,
      };

      const prevItems = folderCache[folder]?.items || items;
      const updatedItems = [newItem, ...prevItems];
      folderCache[folder] = {
        items: updatedItems,
        nextCursor: folderCache[folder]?.nextCursor || nextCursor,
      };
      setItems(updatedItems);

      onChange(data.secure_url);
      setIsOpen(false);
    } catch (err) {
      setError("Lỗi upload: " + err.message);
    } finally {
      setUploading(false);
    }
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

      {/* Ô nhập link + Nút mở Dropdown chọn ảnh */}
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
          className={`shrink-0 px-2.5 py-2 rounded-lg text-xs font-extrabold border transition flex items-center gap-1 ${
            isOpen
              ? "bg-accent text-white border-accent"
              : "bg-surface border-border hover:border-accent hover:text-accent"
          }`}
          title={`Chọn ảnh từ thư mục ${folder}`}
        >
          <span>🖼️</span>
          <span className="hidden sm:inline">Chọn</span>
          <span className="text-[10px]">{isOpen ? "▲" : "▼"}</span>
        </button>
      </div>

      {/* Dropdown Lưới 1 hàng 4 ảnh */}
      {isOpen && (
        <div
          className={`absolute top-full mt-1.5 z-50 w-[min(92vw,600px)] rounded-2xl bg-surface border-[1.5px] border-border shadow-2xl overflow-hidden ${
            dropdownAlign === "right" ? "right-0" : "left-0"
          }`}
        >
          {/* Thanh công cụ trong Dropdown */}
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
                className={`px-2.5 py-1.5 rounded-full text-[11px] font-extrabold bg-accent text-white cursor-pointer hover:brightness-105 transition ${
                  uploading ? "opacity-60 pointer-events-none" : ""
                }`}
                title={`Upload ảnh mới vào ${folder}`}
              >
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  disabled={uploading}
                  onChange={handleQuickUpload}
                />
                {uploading ? "⏳ Up..." : "📤 Upload"}
              </label>

              <button
                type="button"
                disabled={loading}
                onClick={() => loadFolderImages({ force: true })}
                className="px-2.5 py-1.5 rounded-full text-[11px] font-bold border border-border bg-surface hover:border-accent disabled:opacity-50 transition"
                title="Tải lại danh sách từ Cloudinary"
              >
                {loading ? "⏳" : "🔄"}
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

          {/* Danh sách ảnh dạng lưới 4 cột */}
          <div className="p-2.5 max-h-[320px] overflow-y-auto unit-scrollbar">
            {error ? (
              <div className="text-center py-6 text-xs font-semibold text-rose-500 bg-rose-500/10 rounded-xl px-3">
                {error}
              </div>
            ) : loading && items.length === 0 ? (
              <div className="text-center py-10 text-xs font-semibold text-muted">
                ⏳ Đang tải ảnh từ {folder}...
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
                            src={resolveImageUrl(item.secure_url)}
                            alt={item.display_name}
                            loading="lazy"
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
                  <div className="mt-3 text-center">
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => loadFolderImages({ cursor: nextCursor })}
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

      {/* Ảnh xem trước bên dưới ô input */}
      {value && (
        <div className="inline-flex rounded-lg border border-border bg-slate-900/10 dark:bg-slate-900 overflow-hidden p-1">
          <img
            src={resolveImageUrl(value)}
            alt={label || "Preview"}
            className={`${previewHeightClass} max-w-full object-contain rounded`}
          />
        </div>
      )}
    </div>
  );
}