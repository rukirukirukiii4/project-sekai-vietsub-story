import { useState, useRef, useEffect } from "react";
import { resolveImageUrl } from "../../utils/helpers";
import { uploadUserAvatar } from "../../lib/cloudinary";

const CROP_VIEWPORT = 260;
const EXPORT_SIZE = 400;

function AvatarCropper({ file, onCancel, onConfirm, uploading }) {
  const [imageUrl, setImageUrl] = useState("");
  const [naturalSize, setNaturalSize] = useState({ w: 0, h: 0 });
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);

  const imgRef = useRef(null);
  const dragStartRef = useRef({ pointerX: 0, pointerY: 0, origX: 0, origY: 0 });

  useEffect(() => {
    const url = URL.createObjectURL(file);
    setImageUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const baseScale =
    naturalSize.w > 0 && naturalSize.h > 0
      ? Math.max(CROP_VIEWPORT / naturalSize.w, CROP_VIEWPORT / naturalSize.h)
      : 1;

  const displayW = naturalSize.w * baseScale * zoom;
  const displayH = naturalSize.h * baseScale * zoom;

  const clampOffset = (x, y, w, h) => {
    const maxX = Math.max(0, (w - CROP_VIEWPORT) / 2);
    const maxY = Math.max(0, (h - CROP_VIEWPORT) / 2);
    return {
      x: Math.max(-maxX, Math.min(maxX, x)),
      y: Math.max(-maxY, Math.min(maxY, y)),
    };
  };

  const handleImageLoad = (e) => {
    const { naturalWidth, naturalHeight } = e.currentTarget;
    setNaturalSize({ w: naturalWidth, h: naturalHeight });
    setZoom(1);
    setOffset({ x: 0, y: 0 });
  };

  const handleZoomChange = (newZoom) => {
    const z = Number(newZoom);
    const nextW = naturalSize.w * baseScale * z;
    const nextH = naturalSize.h * baseScale * z;
    setZoom(z);
    setOffset((prev) => clampOffset(prev.x, prev.y, nextW, nextH));
  };

  const handlePointerDown = (e) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    dragStartRef.current = {
      pointerX: e.clientX,
      pointerY: e.clientY,
      origX: offset.x,
      origY: offset.y,
    };
  };

  const handlePointerMove = (e) => {
    if (!dragging) return;
    const dx = e.clientX - dragStartRef.current.pointerX;
    const dy = e.clientY - dragStartRef.current.pointerY;
    setOffset(
      clampOffset(
        dragStartRef.current.origX + dx,
        dragStartRef.current.origY + dy,
        displayW,
        displayH
      )
    );
  };

  const handlePointerUp = () => {
    setDragging(false);
  };

  const handleExportAndUpload = () => {
    if (!imgRef.current || !naturalSize.w) return;

    const canvas = document.createElement("canvas");
    canvas.width = EXPORT_SIZE;
    canvas.height = EXPORT_SIZE;
    const ctx = canvas.getContext("2d");

    const ratio = EXPORT_SIZE / CROP_VIEWPORT;
    const imgLeft = CROP_VIEWPORT / 2 + offset.x - displayW / 2;
    const imgTop = CROP_VIEWPORT / 2 + offset.y - displayH / 2;

    ctx.drawImage(
      imgRef.current,
      imgLeft * ratio,
      imgTop * ratio,
      displayW * ratio,
      displayH * ratio
    );

    canvas.toBlob(
      (blob) => {
        if (blob) {
          onConfirm(blob);
        }
      },
      "image/webp",
      0.92
    );
  };

  return (
    <div className="space-y-4">
      <div className="text-center space-y-1">
        <p className="text-xs font-extrabold">Cắt vùng ảnh làm Avatar</p>
        <p className="text-[11px] text-muted">
          Kéo thả ảnh để căn giữa và dùng thanh trượt để phóng to / thu nhỏ
        </p>
      </div>

      {/* Khung cắt ảnh */}
      <div className="flex justify-center">
        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          style={{ width: CROP_VIEWPORT, height: CROP_VIEWPORT }}
          className={`relative overflow-hidden rounded-2xl bg-slate-900 border-2 border-border touch-none select-none ${
            dragging ? "cursor-grabbing" : "cursor-grab"
          }`}
        >
          {imageUrl && (
            <img
              ref={imgRef}
              src={imageUrl}
              alt="Crop preview"
              onLoad={handleImageLoad}
              draggable={false}
              style={{
                width: displayW || "auto",
                height: displayH || "auto",
                left: CROP_VIEWPORT / 2 + offset.x - displayW / 2,
                top: CROP_VIEWPORT / 2 + offset.y - displayH / 2,
              }}
              className="absolute max-w-none pointer-events-none"
            />
          )}

          {/* Lớp phủ tối làm nổi vòng tròn cắt Avatar */}
          <div
            aria-hidden="true"
            className="absolute inset-0 rounded-full pointer-events-none"
            style={{
              boxShadow: "0 0 0 9999px rgba(15, 23, 42, 0.58)",
              border: "2px solid rgba(255, 255, 255, 0.9)",
            }}
          />
        </div>
      </div>

      {/* Thanh Zoom */}
      <div className="max-w-[260px] mx-auto flex items-center gap-3">
        <span className="text-[11px] font-bold text-muted shrink-0">Zoom</span>
        <input
          type="range"
          min="1"
          max="3"
          step="0.05"
          value={zoom}
          onChange={(e) => handleZoomChange(e.target.value)}
          className="flex-1 accent-[var(--accent)] cursor-pointer"
        />
        <span className="text-[11px] font-mono font-bold w-9 text-right">
          {zoom.toFixed(1)}x
        </span>
      </div>

      <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
        <button
          type="button"
          disabled={uploading}
          onClick={onCancel}
          className="px-4 py-2 rounded-full text-xs font-bold border border-border bg-surface-alt hover:border-accent disabled:opacity-50 transition"
        >
          Chọn ảnh khác
        </button>
        <button
          type="button"
          disabled={uploading || !naturalSize.w}
          onClick={handleExportAndUpload}
          className="px-5 py-2 rounded-full text-xs font-extrabold bg-slate-900 text-white dark:bg-white dark:text-slate-900 hover:opacity-90 disabled:opacity-50 transition"
        >
          {uploading ? "Đang tải lên..." : "Xác nhận & Lưu"}
        </button>
      </div>
    </div>
  );
}

export function AvatarPickerModal({
  isOpen,
  onClose,
  currentUser,
  characters,
  onSelectAvatarUrl,
}) {
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  if (!isOpen) return null;

  const handlePickFile = (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      alert("Vui lòng chọn ảnh có dung lượng dưới 10MB.");
      return;
    }
    setSelectedFile(file);
  };

  const handleConfirmCroppedBlob = async (blob) => {
    setUploading(true);
    try {
      const uploaded = await uploadUserAvatar(blob);
      await onSelectAvatarUrl(uploaded.secure_url);
      setSelectedFile(null);
    } catch (err) {
      alert("Lỗi upload avatar: " + err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleClose = () => {
    if (uploading) return;
    setSelectedFile(null);
    onClose();
  };

  return (
    <div
      onClick={handleClose}
      className="fixed inset-0 z-[100] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl bg-surface border-[1.5px] border-border rounded-2xl shadow-2xl overflow-hidden"
      >
        <div className="px-5 py-3.5 border-b border-border bg-surface-alt flex items-center justify-between">
          <h3 className="font-extrabold text-sm">
            Chọn Ảnh Đại Diện (Avatar)
          </h3>
          <button
            type="button"
            onClick={handleClose}
            className="w-7 h-7 rounded-full hover:bg-border/60 font-bold text-muted"
          >
            ✕
          </button>
        </div>

        <div className="p-4 space-y-4 max-h-[80vh] overflow-y-auto unit-scrollbar">
          {selectedFile ? (
            <AvatarCropper
              file={selectedFile}
              uploading={uploading}
              onCancel={() => setSelectedFile(null)}
              onConfirm={handleConfirmCroppedBlob}
            />
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-2.5">
                <label className="px-4 py-2 rounded-full text-xs font-extrabold bg-slate-900 text-white dark:bg-white dark:text-slate-900 cursor-pointer hover:opacity-90 transition">
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handlePickFile}
                  />
                  Tải ảnh từ máy tính
                </label>

                {currentUser.googleAvatarUrl && (
                  <button
                    type="button"
                    onClick={() =>
                      onSelectAvatarUrl(currentUser.googleAvatarUrl)
                    }
                    className="px-4 py-2 rounded-full text-xs font-bold border border-border bg-surface-alt hover:border-accent transition"
                  >
                    Dùng lại Avatar Google
                  </button>
                )}
              </div>

              <div>
                <div className="text-xs font-extrabold text-muted mb-2.5">
                  Hoặc chọn Avatar nhân vật (26 nhân vật):
                </div>
                <div className="grid grid-cols-4 sm:grid-cols-6 gap-2.5">
                  {characters.map((ch) => {
                    const isPicked = currentUser.avatarUrl === ch.avatar;
                    return (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => onSelectAvatarUrl(ch.avatar)}
                        className={`p-1.5 rounded-xl border text-center transition flex flex-col items-center gap-1 ${
                          isPicked
                            ? "border-accent bg-accent-soft ring-2 ring-accent/40"
                            : "border-border bg-surface-alt hover:border-accent"
                        }`}
                      >
                        <img
                          src={resolveImageUrl(ch.avatar)}
                          alt={ch.name}
                          className="w-12 h-12 rounded-full object-cover"
                        />
                        <span className="text-[10px] font-bold truncate w-full">
                          {ch.name.split(" ").pop()}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export function CoverPickerModal({
  isOpen,
  onClose,
  coverCharId,
  characters,
  onSelectCoverChar,
}) {
  if (!isOpen) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[100] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl bg-surface border-[1.5px] border-border rounded-2xl shadow-2xl overflow-hidden"
      >
        <div className="px-5 py-3.5 border-b border-border bg-surface-alt flex items-center justify-between">
          <h3 className="font-extrabold text-sm">
            Chọn Nhân Vật Ảnh Bìa (Màu trang đổi theo nhân vật)
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-full hover:bg-border/60 font-bold text-muted"
          >
            ✕
          </button>
        </div>

        <div className="p-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 max-h-[75vh] overflow-y-auto unit-scrollbar">
          {characters.map((ch) => {
            const isPicked = coverCharId === ch.id;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => onSelectCoverChar(ch.id)}
                className={`p-2 rounded-xl border text-left transition flex items-center gap-2.5 ${
                  isPicked
                    ? "border-accent bg-accent-soft ring-2 ring-accent/40"
                    : "border-border bg-surface-alt hover:border-accent"
                }`}
              >
                <img
                  src={resolveImageUrl(ch.avatar)}
                  alt={ch.name}
                  className="w-10 h-10 rounded-full object-cover shrink-0 border-2"
                  style={{ borderColor: ch.color }}
                />
                <div className="min-w-0">
                  <div className="text-xs font-extrabold truncate">
                    {ch.name}
                  </div>
                  <div className="flex items-center gap-1 text-[10px] text-muted">
                    <span
                      className="w-2.5 h-2.5 rounded-full inline-block"
                      style={{ backgroundColor: ch.color }}
                    />
                    <span>{ch.color}</span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}