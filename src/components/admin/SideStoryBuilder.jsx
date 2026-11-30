import { useState, useEffect } from "react";
import { useData } from "../../contexts/DataContext";
import { supabase } from "../../lib/supabase";
import { resolveImageUrl, resolveAudioUrl } from "../../utils/helpers";

export default function SideStoryBuilder() {
  const { characters, saveSideStory, deleteSideStory, saveCharacterVoice } =
    useData();
  const [selectedCharId, setSelectedCharId] = useState(
    characters[0]?.id || "miku"
  );

  // State cho Voice tên nhân vật
  const [voiceUrl, setVoiceUrl] = useState("");
  const [uploadingVoice, setUploadingVoice] = useState(false);
  const [savingVoice, setSavingVoice] = useState(false);
  const [voiceMsg, setVoiceMsg] = useState({ type: "", text: "" });
  const [voicePickerOpen, setVoicePickerOpen] = useState(false);
  const [voiceList, setVoiceList] = useState([]);
  const [loadingVoiceList, setLoadingVoiceList] = useState(false);

  // State cho thẻ Side Story
  const [editingId, setEditingId] = useState(null);
  const [title, setTitle] = useState("");
  const [rarity, setRarity] = useState("4");
  const [icon, setIcon] = useState("");
  const [part1Url, setPart1Url] = useState("");
  const [part2Url, setPart2Url] = useState("");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState({ type: "", text: "" });

  const activeChar = characters.find((c) => c.id === selectedCharId);
  const sideStories = activeChar?.sideStories || [];

  useEffect(() => {
    setVoiceUrl(activeChar?.voiceUrl || "");
    setVoiceMsg({ type: "", text: "" });
    setVoicePickerOpen(false);
  }, [selectedCharId, activeChar?.voiceUrl]);

  const resetForm = () => {
    setEditingId(null);
    setTitle("");
    setRarity("4");
    setIcon("");
    setPart1Url("");
    setPart2Url("");
  };

  // Upload voice .ogg lên Cloudinary folder web_sekai/bgm/character_name
  const handleUploadVoiceFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
    const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;
    if (!cloudName || !uploadPreset) {
      alert("Thiếu cấu hình Cloudinary trong .env!");
      return;
    }

    setUploadingVoice(true);
    setVoiceMsg({ type: "", text: "" });
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("upload_preset", uploadPreset);
      fd.append("asset_folder", "web_sekai/bgm/character_name");

      const res = await fetch(
        `https://api.cloudinary.com/v1_1/${cloudName}/auto/upload`,
        { method: "POST", body: fd }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error?.message || "Upload thất bại.");

      setVoiceUrl(data.secure_url);
      setVoiceMsg({
        type: "success",
        text: "Đã tải file lên Cloudinary! Bấm 'Lưu Voice' để cập nhật vào nhân vật.",
      });
    } catch (err) {
      setVoiceMsg({ type: "error", text: "Lỗi upload: " + err.message });
    } finally {
      setUploadingVoice(false);
    }
  };

  const handleToggleVoicePicker = async () => {
    if (voicePickerOpen) {
      setVoicePickerOpen(false);
      return;
    }
    setVoicePickerOpen(true);
    setLoadingVoiceList(true);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const token = session?.access_token || "";
      const res = await fetch(
        `/api/cloudinary-assets?folder=${encodeURIComponent(
          "web_sekai/bgm/character_name"
        )}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const data = await res.json();
      if (res.ok) setVoiceList(data.resources || []);
    } catch (err) {
      console.error("Không tải được kho voice:", err);
    } finally {
      setLoadingVoiceList(false);
    }
  };

  const handleSaveVoice = async () => {
    setSavingVoice(true);
    setVoiceMsg({ type: "", text: "" });
    const res = await saveCharacterVoice(selectedCharId, voiceUrl.trim());
    setSavingVoice(false);

    if (!res.ok) {
      setVoiceMsg({ type: "error", text: "Lỗi lưu: " + res.message });
    } else {
      setVoiceMsg({
        type: "success",
        text: `✓ Đã lưu Voice cho ${activeChar?.name}!`,
      });
    }
  };

  const handleEdit = (ss) => {
    setEditingId(ss.id);
    setTitle(ss.title || "");
    setRarity(String(ss.rarity || "4"));
    setIcon(ss.icon || "");
    setPart1Url(ss.part1Url || "");
    setPart2Url(ss.part2Url || "");
    setMsg({ type: "", text: "" });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMsg({ type: "", text: "" });

    if (!title.trim()) {
      setMsg({ type: "error", text: "Vui lòng nhập tên thẻ Side Story." });
      return;
    }

    setSaving(true);
    const id = editingId || `${selectedCharId}-${Date.now()}`;
    const res = await saveSideStory({
      id,
      characterId: selectedCharId,
      title: title.trim(),
      rarity,
      icon: icon.trim(),
      part1Url: part1Url.trim(),
      part2Url: part2Url.trim(),
    });
    setSaving(false);

    if (!res.ok) {
      setMsg({ type: "error", text: "Lỗi lưu: " + res.message });
      return;
    }

    setMsg({
      type: "success",
      text: editingId
        ? "✓ Đã cập nhật thẻ Side Story!"
        : `✓ Đã thêm thẻ mới cho ${activeChar?.name}!`,
    });
    resetForm();
  };

  const handleDelete = async (ss) => {
    if (!window.confirm(`Xóa thẻ "${ss.title}"?`)) return;
    const res = await deleteSideStory(ss.id);
    if (!res.ok) alert("Lỗi xóa: " + res.message);
  };

  return (
    <div className="space-y-5">
      {/* KHUNG CHỌN NHÂN VẬT + GẮN VOICE TÊN NHÂN VẬT */}
      <section className="bg-surface border-[1.5px] border-border rounded-2xl p-4 md:p-5 sekai-shadow space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end border-b border-border pb-4">
          <div>
            <label className="block text-xs font-bold text-muted mb-1">
              Chọn nhân vật cần chỉnh sửa
            </label>
            <select
              disabled={Boolean(editingId)}
              value={selectedCharId}
              onChange={(e) => {
                setSelectedCharId(e.target.value);
                resetForm();
              }}
              className="w-full px-3 py-2.5 rounded-xl text-xs font-bold border-[1.5px] border-border bg-surface-alt outline-none focus:border-accent disabled:opacity-60"
            >
              {characters.map((ch) => (
                <option key={ch.id} value={ch.id}>
                  {ch.name} ({ch.sideStories?.length || 0} thẻ{" "}
                  {ch.voiceUrl ? "• 🗣️ Có voice" : ""})
                </option>
              ))}
            </select>
          </div>

          <div className="text-xs text-muted">
            Đang chọn:{" "}
            <strong className="text-[var(--text)]">{activeChar?.name}</strong>{" "}
            {activeChar?.voiceUrl ? (
              <span className="text-emerald-500 font-bold">• Đã gắn Voice</span>
            ) : (
              <span>• Chưa có Voice</span>
            )}
          </div>
        </div>

        {/* Mục Upload & Gắn Voice */}
        <div className="p-3.5 rounded-xl bg-surface-alt border border-border space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div>
              <div className="text-xs font-extrabold">
                🗣️ Âm thanh đọc tên {activeChar?.name} (.ogg)
              </div>
              <div className="text-[11px] text-muted">
                Phát 1 lần khi bấm chọn nhân vật ở trang Side Story
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <input
                id="char-voice-upload"
                type="file"
                accept="audio/*,.ogg"
                className="hidden"
                disabled={uploadingVoice}
                onChange={handleUploadVoiceFile}
              />
              <label
                htmlFor="char-voice-upload"
                className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold bg-accent text-white cursor-pointer hover:brightness-105 transition ${
                  uploadingVoice ? "opacity-60 pointer-events-none" : ""
                }`}
              >
                {uploadingVoice ? "⏳ Đang tải..." : "📤 Upload file .ogg"}
              </label>

              <button
                type="button"
                onClick={handleToggleVoicePicker}
                className="px-3.5 py-1.5 rounded-full text-xs font-bold border border-border bg-surface hover:border-accent hover:text-accent transition"
              >
                {voicePickerOpen ? "✕ Đóng kho Voice" : "🎵 Chọn từ kho Voice"}
              </button>
            </div>
          </div>

          {voicePickerOpen && (
            <div className="p-2.5 rounded-xl bg-surface border border-border max-h-44 overflow-y-auto unit-scrollbar space-y-1.5">
              {loadingVoiceList ? (
                <p className="text-xs text-muted text-center py-3">
                  ⏳ Đang tải từ web_sekai/bgm/character_name...
                </p>
              ) : voiceList.length === 0 ? (
                <p className="text-xs text-muted text-center py-3">
                  Chưa có file nào trong web_sekai/bgm/character_name.
                </p>
              ) : (
                voiceList.map((item) => (
                  <button
                    key={item.public_id}
                    type="button"
                    onClick={() => {
                      setVoiceUrl(item.secure_url);
                      setVoicePickerOpen(false);
                    }}
                    className="w-full text-left px-3 py-2 rounded-lg text-xs font-bold bg-surface-alt hover:bg-accent-soft hover:text-accent flex items-center justify-between gap-2 transition"
                  >
                    <span className="truncate">🗣️ {item.display_name}</span>
                    <span className="text-[10px] text-muted shrink-0">
                      Chọn
                    </span>
                  </button>
                ))
              )}
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={voiceUrl}
              onChange={(e) => setVoiceUrl(e.target.value)}
              placeholder="Dán link file .ogg hoặc bấm Upload ở trên..."
              className="flex-1 px-3 py-2 rounded-lg text-xs border border-border bg-surface outline-none focus:border-accent"
            />
            <button
              type="button"
              disabled={savingVoice}
              onClick={handleSaveVoice}
              className="px-5 py-2 rounded-lg text-xs font-black bg-accent text-white hover:brightness-105 disabled:opacity-50 transition shrink-0"
            >
              {savingVoice ? "⏳ Đang lưu..." : "💾 Lưu Voice"}
            </button>
          </div>

          {voiceUrl && (
            <audio
              controls
              preload="none"
              src={resolveAudioUrl(voiceUrl)}
              className="w-full h-9"
            />
          )}

          {voiceMsg.text && (
            <p
              className={`text-xs font-bold px-3 py-1.5 rounded-lg ${
                voiceMsg.type === "error"
                  ? "text-rose-500 bg-rose-500/10"
                  : "text-emerald-600 bg-emerald-500/10"
              }`}
            >
              {voiceMsg.text}
            </p>
          )}
        </div>
      </section>

      {/* FORM THÊM / SỬA THẺ SIDE STORY */}
      <form
        onSubmit={handleSubmit}
        className="bg-surface border-[1.5px] border-border rounded-2xl p-4 md:p-5 sekai-shadow space-y-4"
      >
        <div className="flex items-center justify-between gap-2 flex-wrap border-b border-border pb-3">
          <h2 className="text-base font-extrabold">
            {editingId
              ? "✏️ Sửa thẻ Side Story"
              : `🃏 Thêm thẻ Side Story cho ${activeChar?.name || "nhân vật"}`}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="px-3 py-1 rounded-full text-xs font-bold border border-border bg-surface-alt"
            >
              ✕ Hủy sửa
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-muted mb-1">
              Tên thẻ *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ví dụ: Masquerade gò bó"
              className="w-full px-3 py-2 rounded-xl text-xs border-[1.5px] border-border bg-surface-alt outline-none focus:border-accent"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-muted mb-1">
              Độ hiếm
            </label>
            <select
              value={rarity}
              onChange={(e) => setRarity(e.target.value)}
              className="w-full px-3 py-2 rounded-xl text-xs font-bold border-[1.5px] border-border bg-surface-alt outline-none focus:border-accent"
            >
              <option value="4">★★★★ (4 sao)</option>
              <option value="bd">🎂 Birthday (BD)</option>
              <option value="3">★★★ (3 sao)</option>
              <option value="2">★★ (2 sao)</option>
              <option value="1">★ (1 sao)</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-bold text-muted mb-1">
              Link ảnh Icon thẻ
            </label>
            <input
              type="text"
              value={icon}
              onChange={(e) => setIcon(e.target.value)}
              placeholder="https://res.cloudinary.com/..."
              className="w-full px-3 py-2 rounded-xl text-xs border-[1.5px] border-border bg-surface-alt outline-none focus:border-accent"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-muted mb-1">
              Link Facebook Phần 1
            </label>
            <input
              type="text"
              value={part1Url}
              onChange={(e) => setPart1Url(e.target.value)}
              placeholder="https://www.facebook.com/..."
              className="w-full px-3 py-2 rounded-xl text-xs border-[1.5px] border-border bg-surface-alt outline-none focus:border-accent"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-muted mb-1">
              Link Facebook Phần 2
            </label>
            <input
              type="text"
              value={part2Url}
              onChange={(e) => setPart2Url(e.target.value)}
              placeholder="https://www.facebook.com/..."
              className="w-full px-3 py-2 rounded-xl text-xs border-[1.5px] border-border bg-surface-alt outline-none focus:border-accent"
            />
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 flex-wrap pt-1">
          <div>
            {msg.text && (
              <span
                className={`text-xs font-bold px-3 py-1.5 rounded-lg ${
                  msg.type === "error"
                    ? "text-rose-500 bg-rose-500/10"
                    : "text-emerald-600 bg-emerald-500/10"
                }`}
              >
                {msg.text}
              </span>
            )}
          </div>
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 rounded-full text-xs font-black bg-accent text-white hover:brightness-105 disabled:opacity-50 transition"
          >
            {saving
              ? "⏳ Đang lưu..."
              : editingId
              ? "💾 Cập nhật Side Story"
              : "✅ Hoàn tất & Thêm thẻ"}
          </button>
        </div>
      </form>

      {/* Danh sách thẻ của nhân vật đang chọn */}
      <section className="bg-surface border-[1.5px] border-border rounded-2xl p-4 md:p-5 sekai-shadow space-y-3">
        <h3 className="text-sm font-extrabold">
          Side Story của {activeChar?.name} ({sideStories.length} thẻ)
        </h3>
        {sideStories.length === 0 ? (
          <p className="text-xs text-muted py-4">
            Nhân vật này chưa có Side Story nào.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {sideStories.map((ss) => (
              <div
                key={ss.id}
                className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-surface-alt border border-border"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {ss.icon && (
                    <img
                      src={resolveImageUrl(ss.icon)}
                      alt={ss.title}
                      className="w-10 h-10 rounded-lg object-cover shrink-0 border border-border"
                    />
                  )}
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold truncate">
                      {ss.title}
                    </div>
                    <div className="text-[11px] text-muted">
                      Độ hiếm: {ss.rarity}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleEdit(ss)}
                    className="px-2.5 py-1 rounded-lg text-xs font-bold border border-border bg-surface hover:border-accent"
                  >
                    ✏️
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(ss)}
                    className="px-2.5 py-1 rounded-lg text-xs font-bold border border-rose-500/30 text-rose-500 hover:bg-rose-500 hover:text-white"
                  >
                    🗑️
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}