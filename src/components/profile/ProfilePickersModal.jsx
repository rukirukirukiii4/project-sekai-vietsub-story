import { useState } from "react";
import { resolveImageUrl } from "../../utils/helpers";
import { uploadToCloudinary } from "../../lib/cloudinary";

export function AvatarPickerModal({
  isOpen,
  onClose,
  currentUser,
  characters,
  onSelectAvatarUrl,
}) {
  const [uploading, setUploading] = useState(false);

  if (!isOpen) return null;

  const handleUploadCustomAvatar = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (file.size > 3 * 1024 * 1024) {
      alert("Ảnh đại diện tối đa 3MB thôi nhé!");
      return;
    }

    setUploading(true);
    try {
      const uploaded = await uploadToCloudinary(file, "web_sekai/user_avatars");
      await onSelectAvatarUrl(uploaded.secure_url);
    } catch (err) {
      alert("Lỗi upload avatar: " + err.message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[100] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl bg-surface border-[1.5px] border-border rounded-2xl shadow-2xl overflow-hidden"
      >
        <div className="px-5 py-3.5 border-b border-border bg-surface-alt flex items-center justify-between">
          <h3 className="font-extrabold text-sm">
            📷 Chọn Ảnh Đại Diện (Avatar)
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-full hover:bg-border/60 font-bold text-muted"
          >
            ✕
          </button>
        </div>

        <div className="p-4 space-y-4 max-h-[75vh] overflow-y-auto unit-scrollbar">
          <div className="flex flex-wrap items-center gap-2.5">
            <label
              className={`px-4 py-2 rounded-full text-xs font-extrabold bg-accent text-white cursor-pointer hover:brightness-105 transition ${
                uploading ? "opacity-60 pointer-events-none" : ""
              }`}
            >
              <input
                type="file"
                accept="image/*"
                className="hidden"
                disabled={uploading}
                onChange={handleUploadCustomAvatar}
              />
              {uploading
                ? "⏳ Đang tải ảnh lên..."
                : "📤 Tải ảnh từ máy tính"}
            </label>

            {currentUser.googleAvatarUrl && (
              <button
                type="button"
                onClick={() => onSelectAvatarUrl(currentUser.googleAvatarUrl)}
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