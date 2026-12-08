import { useState } from "react";
import { UNITS } from "../../../constants/units";
import { resolveAudioUrl } from "../../../utils/helpers";
import {
  fetchCloudinaryFolder,
  uploadToCloudinary,
} from "../../../lib/cloudinary";
import CloudinaryImageField from "../CloudinaryImageField";

const STORY_TYPES = [
  { value: "event", label: "Event Story" },
  { value: "main", label: "Main Story" },
  { value: "mixed", label: "Mixed Event" },
  { value: "compilation", label: "Tổng hợp (Compilation)" },
];

export default function StoryGeneralForm({
  form,
  editingId,
  isDuplicateId,
  onUpdateField,
  onReset,
}) {
  const [uploadingBgm, setUploadingBgm] = useState(false);
  const [bgmPickerOpen, setBgmPickerOpen] = useState(false);
  const [bgmList, setBgmList] = useState([]);
  const [loadingBgmList, setLoadingBgmList] = useState(false);

  const handleUploadBgmFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setUploadingBgm(true);
    try {
      const uploaded = await uploadToCloudinary(file, "web_sekai/bgm");
      onUpdateField("bgm", uploaded.secure_url);
      if (!form.bgmTitle.trim()) {
        onUpdateField("bgmTitle", file.name.replace(/\.[^/.]+$/, ""));
      }
    } catch (err) {
      alert("Lỗi upload BGM: " + err.message);
    } finally {
      setUploadingBgm(false);
    }
  };

  const handleToggleBgmPicker = async () => {
    if (bgmPickerOpen) {
      setBgmPickerOpen(false);
      return;
    }
    setBgmPickerOpen(true);
    setLoadingBgmList(true);
    try {
      const data = await fetchCloudinaryFolder("web_sekai/bgm");
      setBgmList(data.items);
    } catch (err) {
      console.error("Không tải được kho BGM:", err);
    } finally {
      setLoadingBgmList(false);
    }
  };

  return (
    <section className="bg-surface border-[1.5px] border-border rounded-2xl p-4 md:p-5 sekai-shadow space-y-4">
      <div className="flex items-center justify-between gap-2 flex-wrap border-b border-border pb-3">
        <div>
          <h2 className="text-base font-extrabold">
            {editingId
              ? `Đang chỉnh sửa Story: ${editingId}`
              : "1. Thông tin chung của Story"}
          </h2>
          <p className="text-xs text-muted">
            Bấm Hoàn tất ở cuối trang để lưu thẳng lên Database Supabase
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setBgmPickerOpen(false);
            onReset();
          }}
          className="px-3.5 py-1.5 rounded-full text-xs font-bold border border-border bg-surface-alt hover:border-accent transition"
        >
          {editingId ? "✕ Hủy sửa (Tạo mới)" : "Làm mới Form"}
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div>
          <label className="block text-xs font-bold text-muted mb-1">
            ID Story *
          </label>
          <input
            type="text"
            disabled={Boolean(editingId)}
            value={form.id}
            onChange={(e) => onUpdateField("id", e.target.value)}
            placeholder='Ví dụ: "3" hoặc "ev3-story"'
            className={`w-full px-3 py-2 rounded-xl text-xs border-[1.5px] bg-surface-alt outline-none focus:border-accent disabled:opacity-60 ${
              isDuplicateId ? "border-rose-500" : "border-border"
            }`}
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-muted mb-1">
            Số thứ tự (number)
          </label>
          <input
            type="text"
            value={form.number}
            onChange={(e) => onUpdateField("number", e.target.value)}
            placeholder="Ví dụ: Event #3"
            className="w-full px-3 py-2 rounded-xl text-xs border-[1.5px] border-border bg-surface-alt outline-none focus:border-accent"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-muted mb-1">
            Nhóm nhạc (unit)
          </label>
          <select
            value={form.unit}
            onChange={(e) => onUpdateField("unit", e.target.value)}
            className="w-full px-3 py-2 rounded-xl text-xs font-bold border-[1.5px] border-border bg-surface-alt outline-none focus:border-accent"
          >
            {Object.entries(UNITS)
              .filter(([key]) => key !== "all")
              .map(([key, info]) => (
                <option key={key} value={key}>
                  {info.name} ({key})
                </option>
              ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-bold text-muted mb-1">
            Loại truyện (type)
          </label>
          <select
            value={form.type}
            onChange={(e) => onUpdateField("type", e.target.value)}
            className="w-full px-3 py-2 rounded-xl text-xs font-bold border-[1.5px] border-border bg-surface-alt outline-none focus:border-accent"
          >
            {STORY_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-2">
          <label className="block text-xs font-bold text-muted mb-1">
            Tên tiếng Việt (title) *
          </label>
          <input
            type="text"
            value={form.title}
            onChange={(e) => onUpdateField("title", e.target.value)}
            placeholder="Tên Event tiếng Việt..."
            className="w-full px-3 py-2 rounded-xl text-xs border-[1.5px] border-border bg-surface-alt outline-none focus:border-accent"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block text-xs font-bold text-muted mb-1">
            Tên gốc / tiếng Nhật (jpTitle)
          </label>
          <input
            type="text"
            value={form.jpTitle}
            onChange={(e) => onUpdateField("jpTitle", e.target.value)}
            placeholder="Ví dụ: 全力！ワンダーハロウィン！"
            className="w-full px-3 py-2 rounded-xl text-xs border-[1.5px] border-border bg-surface-alt outline-none focus:border-accent"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-muted mb-1">
            Năm phát hành (date)
          </label>
          <input
            type="text"
            value={form.date}
            onChange={(e) => onUpdateField("date", e.target.value)}
            placeholder="2020"
            className="w-full px-3 py-2 rounded-xl text-xs border-[1.5px] border-border bg-surface-alt outline-none focus:border-accent"
          />
        </div>

        <div className="flex items-end pb-1.5">
          <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-bold select-none">
            <input
              type="checkbox"
              checked={form.keyStory}
              onChange={(e) => onUpdateField("keyStory", e.target.checked)}
              className="w-4 h-4 accent-[var(--accent)] rounded"
            />
            <span>Là Key Story</span>
          </label>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
        <CloudinaryImageField
          label="Link Banner (5:2)"
          folder="web_sekai/banner_images"
          value={form.banner}
          onChange={(url) => onUpdateField("banner", url)}
          dropdownAlign="left"
          previewHeightClass="h-16"
        />
        <CloudinaryImageField
          label="Link Background (16:9)"
          folder="web_sekai/bg_image"
          value={form.bgImage}
          onChange={(url) => onUpdateField("bgImage", url)}
          dropdownAlign="left"
          previewHeightClass="h-16"
        />
        <CloudinaryImageField
          label="Link Logo Event"
          folder="web_sekai/event_logo"
          value={form.logo}
          onChange={(url) => onUpdateField("logo", url)}
          dropdownAlign="right"
          previewHeightClass="h-16"
        />
      </div>

      {/* Nhạc nền BGM */}
      <div className="p-3.5 rounded-xl bg-surface-alt border border-border space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div>
            <div className="text-xs font-extrabold">
              Nhạc nền BGM của Event (.ogg / .mp3)
            </div>
            <div className="text-[11px] text-muted">
              Tự động phát lặp lại ở trang chủ và tắt ngay khi vào đọc Story
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <input
              id="story-bgm-upload"
              type="file"
              accept="audio/*,.ogg"
              className="hidden"
              disabled={uploadingBgm}
              onChange={handleUploadBgmFile}
            />
            <label
              htmlFor="story-bgm-upload"
              className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold bg-accent text-white cursor-pointer hover:brightness-105 transition ${
                uploadingBgm ? "opacity-60 pointer-events-none" : ""
              }`}
            >
              {uploadingBgm ? "Đang tải lên..." : "+ Upload .ogg"}
            </label>

            <button
              type="button"
              onClick={handleToggleBgmPicker}
              className="px-3.5 py-1.5 rounded-full text-xs font-bold border border-border bg-surface hover:border-accent hover:text-accent transition"
            >
              {bgmPickerOpen ? "Đóng kho BGM" : "Chọn từ kho BGM"}
            </button>
          </div>
        </div>

        {bgmPickerOpen && (
          <div className="p-2.5 rounded-xl bg-surface border border-border max-h-48 overflow-y-auto unit-scrollbar space-y-1.5">
            {loadingBgmList ? (
              <p className="text-xs text-muted text-center py-3">
                Đang tải danh sách nhạc từ Cloudinary...
              </p>
            ) : bgmList.length === 0 ? (
              <p className="text-xs text-muted text-center py-3">
                Chưa có file nhạc nào trong web_sekai/bgm.
              </p>
            ) : (
              bgmList.map((item) => (
                <button
                  key={item.public_id}
                  type="button"
                  onClick={() => {
                    onUpdateField("bgm", item.secure_url);
                    if (!form.bgmTitle.trim()) {
                      onUpdateField("bgmTitle", item.display_name);
                    }
                    setBgmPickerOpen(false);
                  }}
                  className="w-full text-left px-3 py-2 rounded-lg text-xs font-bold bg-surface-alt hover:bg-accent-soft hover:text-accent flex items-center justify-between gap-2 transition"
                >
                  <span className="truncate">{item.display_name}</span>
                  <span className="text-[10px] text-muted shrink-0">Chọn</span>
                </button>
              ))
            )}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[11px] font-bold text-muted mb-1">
              Link file BGM
            </label>
            <input
              type="text"
              value={form.bgm}
              onChange={(e) => onUpdateField("bgm", e.target.value)}
              placeholder="https://res.cloudinary.com/.../bgm.ogg"
              className="w-full px-3 py-2 rounded-lg text-xs border border-border bg-surface outline-none focus:border-accent"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-muted mb-1">
              Tên bài hát hiển thị (tùy chọn)
            </label>
            <input
              type="text"
              value={form.bgmTitle}
              onChange={(e) => onUpdateField("bgmTitle", e.target.value)}
              placeholder="Ví dụ: needLe (Inst.)"
              className="w-full px-3 py-2 rounded-lg text-xs border border-border bg-surface outline-none focus:border-accent"
            />
          </div>
        </div>

        {form.bgm && (
          <audio
            controls
            loop
            preload="none"
            src={resolveAudioUrl(form.bgm)}
            className="w-full h-9 pt-1"
          />
        )}
      </div>

      <div>
        <label className="block text-xs font-bold text-muted mb-1">
          Tóm tắt nội dung (summary)
        </label>
        <textarea
          rows={3}
          value={form.summary}
          onChange={(e) => onUpdateField("summary", e.target.value)}
          placeholder="Nhập đoạn tóm tắt ngắn cho Story..."
          className="w-full px-3 py-2 rounded-xl text-xs border-[1.5px] border-border bg-surface-alt outline-none focus:border-accent leading-relaxed"
        />
      </div>
    </section>
  );
}