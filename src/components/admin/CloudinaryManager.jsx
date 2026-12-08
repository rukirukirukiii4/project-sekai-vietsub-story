import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { resolveThumbUrl, resolveAudioUrl } from "../../utils/helpers";
import {
  fetchCloudinaryFolder,
  uploadToCloudinary,
  deleteCloudinaryAsset,
} from "../../lib/cloudinary";

const CLOUDINARY_FOLDERS = [
  {
    path: "web_sekai/banner_images",
    label: "Banner (5:2)",
    hint: "Ảnh banner ngang cho danh sách bên trái",
  },
  {
    path: "web_sekai/bg_image",
    label: "Background (16:9)",
    hint: "Ảnh nền khung showcase 1920x1080",
  },
  {
    path: "web_sekai/cards",
    label: "Thẻ nhân vật",
    hint: "Ảnh thẻ Untrained / Trained",
  },
  {
    path: "web_sekai/event_logo",
    label: "Logo Event",
    hint: "Logo PNG tách nền cho từng sự kiện",
  },
  {
    path: "web_sekai/stamp",
    label: "Stamp",
    hint: "Sticker / Stamp nhân vật trong game",
  },
  {
    path: "web_sekai/bgm",
    label: "Nhạc nền (BGM)",
    hint: "File nhạc .ogg / .mp3 cho từng Event",
  },
  {
    path: "web_sekai/bgm/character_name",
    label: "Voice nhân vật",
    hint: "Âm thanh đọc tên nhân vật (.ogg)",
  },
];

function formatBytes(bytes = 0) {
  if (!bytes) return "0 KB";
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

// Khung ảnh tải mượt từng ảnh một (có skeleton lúc chờ)
function ProgressiveThumb({ src, alt, isStamp }) {
  const [loaded, setLoaded] = useState(false);

  return (
    <div
      className={`relative bg-slate-900/10 dark:bg-slate-900 flex items-center justify-center overflow-hidden ${
        isStamp ? "aspect-square p-2.5" : "aspect-video"
      }`}
    >
      {!loaded && (
        <div className="absolute inset-0 bg-slate-200 dark:bg-slate-800 animate-pulse" />
      )}
      <img
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        onLoad={() => setLoaded(true)}
        onError={() => setLoaded(true)}
        className={`w-full h-full object-contain transition-opacity duration-300 ${
          loaded ? "opacity-100" : "opacity-0"
        }`}
      />
    </div>
  );
}

export default function CloudinaryManager() {
  const [activeFolder, setActiveFolder] = useState(CLOUDINARY_FOLDERS[0].path);
  const [assets, setAssets] = useState([]);
  const [nextCursor, setNextCursor] = useState(null);
  const [loadingList, setLoadingList] = useState(false);
  const [listError, setListError] = useState("");
  const [search, setSearch] = useState("");

  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState({ done: 0, total: 0 });
  const [uploadError, setUploadError] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [copiedId, setCopiedId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const loadMoreRef = useRef(null);
  const activeFolderRef = useRef(activeFolder);
  const loadingRef = useRef(false);

  const isStampFolder = activeFolder === "web_sekai/stamp";
  const isBgmFolder =
    activeFolder === "web_sekai/bgm" ||
    activeFolder.startsWith("web_sekai/bgm/");

  const loadFolder = useCallback(
    async (folderPath, { force = false, cursor = "" } = {}) => {
      if (loadingRef.current && cursor) return;
      loadingRef.current = true;
      setLoadingList(true);
      setListError("");

      try {
        const data = await fetchCloudinaryFolder(folderPath, { force, cursor });
        if (activeFolderRef.current !== folderPath) return;
        setAssets(data.items);
        setNextCursor(data.nextCursor);
      } catch (err) {
        if (activeFolderRef.current === folderPath) {
          setListError(err.message);
        }
      } finally {
        loadingRef.current = false;
        setLoadingList(false);
      }
    },
    []
  );

  useEffect(() => {
    activeFolderRef.current = activeFolder;
    setSearch("");
    setAssets([]);
    setNextCursor(null);
    loadFolder(activeFolder);
  }, [activeFolder, loadFolder]);

  // Tự động tải tiếp 20 ảnh khi cuộn xuống gần cuối danh sách
  useEffect(() => {
    const target = loadMoreRef.current;
    if (!target || !nextCursor || search.trim()) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !loadingRef.current) {
          loadFolder(activeFolder, { cursor: nextCursor });
        }
      },
      { rootMargin: "250px" }
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, [activeFolder, nextCursor, search, loadFolder]);

  const handleUploadFiles = async (fileList) => {
    const files = Array.from(fileList || []).filter((f) => {
      if (isBgmFolder) {
        return (
          f.type.startsWith("audio/") ||
          f.name.toLowerCase().endsWith(".ogg") ||
          f.name.toLowerCase().endsWith(".mp3")
        );
      }
      return f.type.startsWith("image/");
    });
    if (files.length === 0) return;

    setUploading(true);
    setUploadError("");
    setUploadProgress({ done: 0, total: files.length });

    const uploadedItems = [];
    const errors = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      try {
        const uploaded = await uploadToCloudinary(file, activeFolder);
        uploadedItems.push(uploaded);
      } catch (err) {
        errors.push(`${file.name}: ${err.message}`);
      }
      setUploadProgress({ done: i + 1, total: files.length });
    }

    if (uploadedItems.length > 0) {
      setAssets((prev) => [...uploadedItems.reverse(), ...prev]);
    }
    if (errors.length > 0) {
      setUploadError(errors.join(" | "));
    }
    setUploading(false);
  };

  const handleCopyUrl = async (item) => {
    try {
      await navigator.clipboard.writeText(item.secure_url);
      setCopiedId(item.public_id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      alert("Trình duyệt không hỗ trợ tự động copy. URL: " + item.secure_url);
    }
  };

  const handleDelete = async (item) => {
    const confirmed = window.confirm(
      `Bạn có chắc muốn xóa vĩnh viễn file "${item.display_name}" khỏi Cloudinary?`
    );
    if (!confirmed) return;

    setDeletingId(item.public_id);
    try {
      const resType =
        item.resource_type || (isBgmFolder ? "video" : "image");
      await deleteCloudinaryAsset(item.public_id, resType, activeFolder);
      setAssets((prev) => prev.filter((a) => a.public_id !== item.public_id));
    } catch (err) {
      alert("Lỗi khi xóa: " + err.message);
    } finally {
      setDeletingId(null);
    }
  };

  const filteredAssets = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return assets;
    return assets.filter(
      (a) =>
        (a.display_name || "").toLowerCase().includes(q) ||
        (a.public_id || "").toLowerCase().includes(q)
    );
  }, [assets, search]);

  const currentFolderMeta = CLOUDINARY_FOLDERS.find(
    (f) => f.path === activeFolder
  );

  return (
    <div className="space-y-5">
      <div className="flex justify-end">
        <button
          type="button"
          disabled={loadingList}
          onClick={() => loadFolder(activeFolder, { force: true })}
          className="px-4 py-2 rounded-full text-xs font-bold border-[1.5px] border-border bg-surface hover:border-accent hover:text-accent disabled:opacity-50 transition"
        >
          {loadingList ? "Đang tải..." : "Tải lại danh sách"}
        </button>
      </div>

      {/* Chọn thư mục */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        {CLOUDINARY_FOLDERS.map((folder) => {
          const isActive = activeFolder === folder.path;
          return (
            <button
              key={folder.path}
              type="button"
              onClick={() => setActiveFolder(folder.path)}
              className={`p-3.5 rounded-2xl border-[1.5px] text-left transition ${
                isActive
                  ? "border-accent bg-accent-soft shadow-sm"
                  : "border-border bg-surface hover:border-accent/60"
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="font-extrabold text-sm truncate">
                  {folder.label}
                </span>
                <span className="text-[10px] font-bold text-muted font-mono truncate">
                  {folder.path.replace("web_sekai/", "")}
                </span>
              </div>
              <div className="text-[11px] text-muted line-clamp-1">
                {folder.hint}
              </div>
            </button>
          );
        })}
      </div>

      {/* Khu vực Upload */}
      <section
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          handleUploadFiles(e.dataTransfer.files);
        }}
        className={`rounded-2xl border-2 border-dashed p-6 text-center transition ${
          isDragging
            ? "border-accent bg-accent-soft"
            : "border-border bg-surface hover:border-accent/60"
        }`}
      >
        <input
          id="cloudinary-file-input"
          type="file"
          multiple
          accept={isBgmFolder ? "audio/*,.ogg" : "image/*"}
          className="hidden"
          disabled={uploading}
          onChange={(e) => {
            handleUploadFiles(e.target.files);
            e.target.value = "";
          }}
        />

        <div className="max-w-md mx-auto space-y-2.5">
          <div className="text-sm font-extrabold">
            Upload vào thư mục{" "}
            <code className="px-2 py-0.5 rounded bg-surface-alt border border-border text-accent">
              {activeFolder}
            </code>
          </div>
          <p className="text-xs text-muted">
            Kéo thả nhiều file vào đây hoặc bấm nút bên dưới để chọn file từ máy
            tính ({currentFolderMeta?.hint}).
          </p>

          <label
            htmlFor="cloudinary-file-input"
            className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-extrabold bg-accent text-white cursor-pointer hover:brightness-105 transition shadow-sm ${
              uploading ? "opacity-60 pointer-events-none" : ""
            }`}
          >
            {uploading
              ? `Đang tải lên (${uploadProgress.done}/${uploadProgress.total})...`
              : isBgmFolder
              ? "+ Chọn file âm thanh"
              : "+ Chọn ảnh để Upload"}
          </label>

          {uploadError && (
            <p className="text-xs font-semibold text-rose-500 bg-rose-500/10 px-3 py-2 rounded-lg">
              {uploadError}
            </p>
          )}
        </div>
      </section>

      {/* Danh sách file */}
      <section className="bg-surface border-[1.5px] border-border rounded-2xl sekai-shadow overflow-hidden">
        <div className="px-4 py-3 border-b-[1.5px] border-border bg-surface-alt flex items-center justify-between gap-3 flex-wrap">
          <div className="font-extrabold text-sm">
            {currentFolderMeta?.label} —{" "}
            <span className="text-accent">{activeFolder}</span> (
            {filteredAssets.length}
            {nextCursor ? "+" : ""})
          </div>

          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm trong danh sách đã tải..."
            className="w-full sm:w-64 px-3.5 py-1.5 rounded-full text-xs border-[1.5px] border-border bg-surface outline-none focus:border-accent"
          />
        </div>

        <div className="p-4">
          {listError ? (
            <div className="text-center py-8 text-xs font-semibold text-rose-500 bg-rose-500/10 rounded-xl px-4">
              {listError}
            </div>
          ) : loadingList && assets.length === 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div
                  key={i}
                  className="rounded-xl border border-border bg-surface-alt overflow-hidden p-3 space-y-2.5 animate-pulse"
                >
                  <div className="aspect-video rounded-lg bg-slate-200 dark:bg-slate-800" />
                  <div className="h-3 w-3/4 rounded bg-slate-200 dark:bg-slate-800" />
                  <div className="h-7 rounded-lg bg-slate-200 dark:bg-slate-800" />
                </div>
              ))}
            </div>
          ) : filteredAssets.length === 0 ? (
            <div className="text-center py-12 text-sm text-muted">
              Chưa có file nào khớp trong danh sách đã tải.
            </div>
          ) : (
            <div
              className={
                isStampFolder
                  ? "grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5"
                  : "grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4"
              }
            >
              {filteredAssets.map((item) => {
                const isCopied = copiedId === item.public_id;
                const isDeleting = deletingId === item.public_id;

                return (
                  <div
                    key={item.public_id}
                    className="rounded-xl border-[1.5px] border-border bg-surface-alt overflow-hidden flex flex-col"
                  >
                    {isBgmFolder ? (
                      <div className="p-3.5 bg-surface border-b border-border flex flex-col items-center justify-center gap-2">
                        <span className="text-[11px] font-extrabold uppercase tracking-wider text-accent">
                          Audio
                        </span>
                        <audio
                          controls
                          loop
                          preload="none"
                          src={resolveAudioUrl(item.secure_url)}
                          className="w-full h-8"
                        />
                      </div>
                    ) : (
                      <div className="relative">
                        <ProgressiveThumb
                          src={resolveThumbUrl(
                            item.secure_url,
                            isStampFolder ? 280 : 420
                          )}
                          alt={item.display_name}
                          isStamp={isStampFolder}
                        />
                        {item.format && (
                          <span className="absolute top-2 right-2 px-1.5 py-0.5 rounded bg-black/65 text-white text-[10px] font-bold uppercase z-10">
                            {item.format}
                          </span>
                        )}
                      </div>
                    )}

                    <div className="p-3 flex flex-col flex-1 gap-2">
                      <div
                        className="text-xs font-extrabold truncate"
                        title={item.display_name}
                      >
                        {item.display_name}
                      </div>
                      <div className="text-[11px] text-muted flex items-center justify-between">
                        <span>
                          {isBgmFolder
                            ? item.duration
                              ? `${Math.round(item.duration)}s • ${(
                                  item.format || "OGG"
                                ).toUpperCase()}`
                              : (item.format || "AUDIO").toUpperCase()
                            : item.width && item.height
                            ? `${item.width}×${item.height}`
                            : "—"}
                        </span>
                        <span>{formatBytes(item.bytes)}</span>
                      </div>

                      <div className="mt-auto pt-2 flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleCopyUrl(item)}
                          className={`flex-1 py-1.5 px-2 rounded-lg text-[11.5px] font-bold transition ${
                            isCopied
                              ? "bg-emerald-500 text-white"
                              : "bg-accent text-white hover:brightness-105"
                          }`}
                        >
                          {isCopied ? "✓ Đã copy" : "Copy Link"}
                        </button>

                        <a
                          href={item.secure_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2 py-1.5 rounded-lg border border-border bg-surface hover:border-accent text-xs font-bold"
                          title="Mở file gốc"
                        >
                          ↗
                        </a>

                        <button
                          type="button"
                          disabled={isDeleting}
                          onClick={() => handleDelete(item)}
                          className="px-2 py-1.5 rounded-lg border border-rose-500/30 text-rose-500 hover:bg-rose-500 hover:text-white text-[11px] font-bold disabled:opacity-50 transition"
                          title="Xóa khỏi Cloudinary"
                        >
                          {isDeleting ? "..." : "Xóa"}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Điểm neo tự động tải thêm khi cuộn + nút tải thêm dự phòng */}
          {nextCursor && (
            <div ref={loadMoreRef} className="mt-5 text-center">
              <button
                type="button"
                disabled={loadingList}
                onClick={() => loadFolder(activeFolder, { cursor: nextCursor })}
                className="px-5 py-2 rounded-full text-xs font-bold border-[1.5px] border-border bg-surface-alt hover:border-accent hover:text-accent transition"
              >
                {loadingList ? "Đang tải..." : "Tải thêm ảnh"}
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}