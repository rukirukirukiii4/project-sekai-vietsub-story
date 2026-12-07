import { useState, useMemo } from "react";
import { useData } from "../../contexts/DataContext";
import { supabase } from "../../lib/supabase";
import { UNITS } from "../../constants/units";
import { resolveAudioUrl } from "../../utils/helpers";
import CloudinaryImageField from "./CloudinaryImageField";

const STORY_TYPES = [
  { value: "event", label: "Event Story" },
  { value: "main", label: "Main Story" },
  { value: "mixed", label: "Mixed Event" },
  { value: "compilation", label: "Tổng hợp (Compilation)" },
];

const CREDIT_FIELDS = [
  { key: "trans", label: "Trans", placeholder: "Ruki" },
  { key: "pr", label: "PR", placeholder: "Hasa" },
  { key: "edit", label: "Edit", placeholder: "Hatsume" },
  { key: "encode", label: "Encode", placeholder: "Ruki" },
  { key: "qc", label: "QC", placeholder: "Ruki" },
];

const createEmptyCredits = () => ({
  trans: "",
  pr: "",
  edit: "",
  encode: "",
  qc: "",
});

const createEmptyChapter = (ep = 1) => ({
  ep: String(ep),
  title: "",
  youtube: "",
  credits: createEmptyCredits(),
});

const createEmptyCard = () => ({
  character: "",
  title: "",
  rarity: 4,
  untrained: "",
  trained: "",
  sideStory1: "",
  sideStory2: "",
});

const createInitialForm = () => ({
  id: "",
  number: "",
  title: "",
  jpTitle: "",
  unit: "ln",
  type: "event",
  keyStory: true,
  date: String(new Date().getFullYear()),
  banner: "",
  bgImage: "",
  logo: "",
  bgm: "",
  bgmTitle: "",
  summary: "",
  chapters: [createEmptyChapter(1)],
  cards: [createEmptyCard()],
  sortOrder: undefined,
});

export default function StoryBuilder() {
  const { events, characters, saveEvent, deleteEvent, broadcastNotification } =
    useData();

  const [form, setForm] = useState(createInitialForm);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState({ type: "", text: "" });

  const [uploadingBgm, setUploadingBgm] = useState(false);
  const [bgmPickerOpen, setBgmPickerOpen] = useState(false);
  const [bgmList, setBgmList] = useState([]);
  const [loadingBgmList, setLoadingBgmList] = useState(false);

  // State cho Thông báo ra mắt / cập nhật tập mới
  const [sendNotif, setSendNotif] = useState(false);
  const [notifMode, setNotifMode] = useState("new_event"); // "new_event" | "new_chapter" | "custom"
  const [notifChapterLabel, setNotifChapterLabel] = useState("1");
  const [customNotifTitle, setCustomNotifTitle] = useState("Thông báo Story mới");
  const [customNotifMsg, setCustomNotifMsg] = useState("");

  const savedStaffNames = useMemo(() => {
    const set = new Set();
    events.forEach((ev) => {
      if (ev.credits) {
        Object.values(ev.credits).forEach((val) => {
          if (val && String(val).trim()) set.add(String(val).trim());
        });
      }
      (ev.chapters || []).forEach((ch) => {
        if (!ch.credits) return;
        Object.values(ch.credits).forEach((val) => {
          if (val && String(val).trim()) set.add(String(val).trim());
        });
      });
    });
    return Array.from(set);
  }, [events]);

  const isDuplicateId = useMemo(() => {
    const cleanId = form.id.trim();
    if (!cleanId || editingId === cleanId) return false;
    return events.some((ev) => ev.id === cleanId);
  }, [form.id, editingId, events]);

  // Nội dung thông báo tự động theo 2 mẫu chuẩn của bạn
  const computedNotif = useMemo(() => {
    const storyName = form.title.trim() || "<Tên Event>";
    if (notifMode === "new_event") {
      return {
        type: "new_story",
        title: "Story mới đã ra mắt!",
        message: `Event ${storyName} đã ra mắt!`,
      };
    }
    if (notifMode === "new_chapter") {
      const chapText = notifChapterLabel.trim() || "<...>";
      return {
        type: "new_chapter",
        title: "Cập nhật tập mới!",
        message: `Đã cập nhật tập ${chapText} - ${storyName}`,
      };
    }
    return {
      type: "new_story",
      title: customNotifTitle.trim() || "Thông báo Story mới",
      message: customNotifMsg.trim(),
    };
  }, [
    notifMode,
    form.title,
    notifChapterLabel,
    customNotifTitle,
    customNotifMsg,
  ]);

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleUploadBgmFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
    const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;
    if (!cloudName || !uploadPreset) {
      alert(
        "Thiếu VITE_CLOUDINARY_CLOUD_NAME hoặc VITE_CLOUDINARY_UPLOAD_PRESET!"
      );
      return;
    }

    setUploadingBgm(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("upload_preset", uploadPreset);
      fd.append("asset_folder", "web_sekai/bgm");

      const res = await fetch(
        `https://api.cloudinary.com/v1_1/${cloudName}/auto/upload`,
        { method: "POST", body: fd }
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error?.message || "Upload nhạc BGM thất bại.");
      }

      updateField("bgm", data.secure_url);
      if (!form.bgmTitle.trim()) {
        updateField("bgmTitle", file.name.replace(/\.[^/.]+$/, ""));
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
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const token = session?.access_token || "";
      const res = await fetch(
        `/api/cloudinary-assets?folder=${encodeURIComponent("web_sekai/bgm")}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const data = await res.json();
      if (res.ok) {
        setBgmList(data.resources || []);
      }
    } catch (err) {
      console.error("Không tải được kho BGM:", err);
    } finally {
      setLoadingBgmList(false);
    }
  };

  const handleSelectEdit = (ev) => {
    setEditingId(ev.id);
    setStatusMsg({ type: "", text: "" });
    setBgmPickerOpen(false);

    // Chuyển sẵn mẫu thông báo sang cập nhật tập mới (nhưng chưa tick gửi để tránh spam)
    setSendNotif(false);
    setNotifMode("new_chapter");
    const lastEp = ev.chapters?.[ev.chapters.length - 1]?.ep;
    setNotifChapterLabel(lastEp !== undefined ? String(lastEp) : "1");

    setForm({
      id: ev.id,
      number: ev.number || "",
      title: ev.title || "",
      jpTitle: ev.jpTitle || "",
      unit: ev.unit || "ln",
      type: ev.type || "event",
      keyStory: Boolean(ev.keyStory),
      date: ev.date || "",
      banner: ev.banner || "",
      bgImage: ev.bgImage || "",
      logo: ev.logo || "",
      bgm: ev.bgm || "",
      bgmTitle: ev.bgmTitle || "",
      summary: ev.summary || "",
      chapters:
        ev.chapters && ev.chapters.length > 0
          ? ev.chapters.map((c) => {
              const chCre = c.credits || {};
              const hasChCre = Object.values(chCre).some(
                (v) => v && String(v).trim()
              );
              const srcCre = hasChCre ? chCre : ev.credits || {};
              return {
                ep: String(c.ep ?? ""),
                title: c.title || "",
                youtube: c.youtube || "",
                credits: {
                  trans: srcCre.trans || "",
                  pr: srcCre.pr || "",
                  edit: srcCre.edit || "",
                  encode: srcCre.encode || "",
                  qc: srcCre.qc || "",
                },
              };
            })
          : [createEmptyChapter(1)],
      cards:
        ev.cards && ev.cards.length > 0
          ? ev.cards.map((c) => ({
              character: c.character || "",
              title: c.title || "",
              rarity: Number(c.rarity) || 4,
              untrained: c.untrained || "",
              trained: c.trained || "",
              sideStory1: c.sideStory1 || "",
              sideStory2: c.sideStory2 || "",
            }))
          : [createEmptyCard()],
      sortOrder: ev.sortOrder,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleAddChapter = () => {
    setForm((prev) => {
      const lastEp = String(
        prev.chapters[prev.chapters.length - 1]?.ep ?? ""
      ).trim();
      const nextEp = /^\d+$/.test(lastEp)
        ? Number(lastEp) + 1
        : lastEp.toUpperCase() === "OP"
        ? 1
        : prev.chapters.length + 1;

      setNotifChapterLabel(String(nextEp));
      return {
        ...prev,
        chapters: [...prev.chapters, createEmptyChapter(nextEp)],
      };
    });
  };

  const handleUpdateChapter = (index, field, value) => {
    setForm((prev) => ({
      ...prev,
      chapters: prev.chapters.map((ch, i) =>
        i === index ? { ...ch, [field]: value } : ch
      ),
    }));
  };

  const handleUpdateChapterCredit = (index, creditKey, value) => {
    setForm((prev) => ({
      ...prev,
      chapters: prev.chapters.map((ch, i) =>
        i === index
          ? {
              ...ch,
              credits: {
                ...(ch.credits || createEmptyCredits()),
                [creditKey]: value,
              },
            }
          : ch
      ),
    }));
  };

  const handleCopyFromPrevChapter = (index) => {
    if (index <= 0) return;
    setForm((prev) => {
      const prevCredits =
        prev.chapters[index - 1]?.credits || createEmptyCredits();
      return {
        ...prev,
        chapters: prev.chapters.map((ch, i) =>
          i === index ? { ...ch, credits: { ...prevCredits } } : ch
        ),
      };
    });
  };

  const handleApplyCreditsToAll = (sourceIndex) => {
    setForm((prev) => {
      const sourceCredits =
        prev.chapters[sourceIndex]?.credits || createEmptyCredits();
      return {
        ...prev,
        chapters: prev.chapters.map((ch) => ({
          ...ch,
          credits: { ...sourceCredits },
        })),
      };
    });
  };

  const handleRemoveChapter = (index) => {
    if (form.chapters.length <= 1) return;
    setForm((prev) => ({
      ...prev,
      chapters: prev.chapters.filter((_, i) => i !== index),
    }));
  };

  const handleAddCard = () => {
    setForm((prev) => ({
      ...prev,
      cards: [...prev.cards, createEmptyCard()],
    }));
  };

  const handleUpdateCard = (index, field, value) => {
    setForm((prev) => ({
      ...prev,
      cards: prev.cards.map((card, i) =>
        i === index ? { ...card, [field]: value } : card
      ),
    }));
  };

  const handleRemoveCard = (index) => {
    if (form.cards.length <= 1) return;
    setForm((prev) => ({
      ...prev,
      cards: prev.cards.filter((_, i) => i !== index),
    }));
  };

  const handleReset = () => {
    setEditingId(null);
    setStatusMsg({ type: "", text: "" });
    setBgmPickerOpen(false);
    setSendNotif(false);
    setNotifMode("new_event");
    setNotifChapterLabel("1");
    setCustomNotifMsg("");
    setForm(createInitialForm());
  };

  const handleSubmitStory = async (e) => {
    e.preventDefault();
    setStatusMsg({ type: "", text: "" });

    const cleanId = form.id.trim();
    const cleanTitle = form.title.trim();

    if (!cleanId || !cleanTitle) {
      setStatusMsg({
        type: "error",
        text: "Vui lòng nhập đầy đủ ID Story và Tên tiếng Việt!",
      });
      return;
    }

    if (isDuplicateId) {
      setStatusMsg({
        type: "error",
        text: `ID "${cleanId}" đã tồn tại! Hãy đổi ID khác hoặc bấm Sửa ở danh sách bên dưới.`,
      });
      return;
    }

    if (form.chapters.some((c) => !c.title.trim())) {
      setStatusMsg({
        type: "error",
        text: "Có tập Chapter chưa nhập tiêu đề!",
      });
      return;
    }

    if (form.cards.some((c) => !c.character.trim() || !c.title.trim())) {
      setStatusMsg({
        type: "error",
        text: "Có Thẻ (Card) chưa nhập tên nhân vật hoặc tên thẻ!",
      });
      return;
    }

    if (sendNotif && !computedNotif.message) {
      setStatusMsg({
        type: "error",
        text: "Vui lòng nhập nội dung thông báo trước khi gửi!",
      });
      return;
    }

    const payload = {
      id: cleanId,
      number: form.number.trim(),
      title: cleanTitle,
      jpTitle: form.jpTitle.trim(),
      unit: form.unit,
      type: form.type,
      keyStory: Boolean(form.keyStory),
      date: form.date.trim(),
      banner: form.banner.trim(),
      bgImage: form.bgImage.trim(),
      logo: form.logo.trim(),
      bgm: form.bgm.trim(),
      bgmTitle: form.bgmTitle.trim(),
      credits: {},
      summary: form.summary.trim(),
      sortOrder: form.sortOrder,
      chapters: form.chapters.map((ch, idx) => {
        const rawEp = String(ch.ep ?? "").trim();
        const cr = ch.credits || {};
        return {
          ep: /^\d+$/.test(rawEp) ? Number(rawEp) : rawEp || idx + 1,
          title: ch.title.trim(),
          youtube: ch.youtube.trim(),
          credits: {
            trans: (cr.trans || "").trim(),
            pr: (cr.pr || "").trim(),
            edit: (cr.edit || "").trim(),
            encode: (cr.encode || "").trim(),
            qc: (cr.qc || "").trim(),
          },
        };
      }),
      cards: form.cards.map((card) => ({
        character: card.character.trim(),
        title: card.title.trim(),
        rarity: Number(card.rarity) || 4,
        untrained: card.untrained.trim(),
        trained: card.trained.trim(),
        sideStory1: card.sideStory1.trim(),
        sideStory2: card.sideStory2.trim(),
      })),
    };

    setSaving(true);
    const res = await saveEvent(payload);

    if (!res.ok) {
      setSaving(false);
      setStatusMsg({ type: "error", text: "Lỗi lưu Supabase: " + res.message });
      return;
    }

    let notifInfoText = "";
    if (sendNotif) {
      const notifRes = await broadcastNotification({
        type: computedNotif.type,
        title: computedNotif.title,
        message: computedNotif.message,
        link: `/event/${cleanId}`,
      });
      if (!notifRes.ok) {
        notifInfoText = ` (Nhưng lỗi gửi thông báo: ${notifRes.message})`;
      } else {
        notifInfoText = ` • 📢 Đã gửi thông báo tới ${notifRes.count} thành viên!`;
      }
      setSendNotif(false);
    }

    setSaving(false);

    setStatusMsg({
      type: "success",
      text: editingId
        ? `✓ Đã cập nhật "${cleanTitle}" lên website!${notifInfoText}`
        : `✓ Đã đăng mới "${cleanTitle}" lên website thành công!${notifInfoText}`,
    });

    if (!editingId) {
      setForm(createInitialForm());
    }
  };

  const handleDeleteEvent = async (ev) => {
    if (!window.confirm(`Bạn có chắc muốn xóa Story "${ev.title}"?`)) return;
    const res = await deleteEvent(ev.id);
    if (!res.ok) {
      alert("Lỗi xóa: " + res.message);
      return;
    }
    if (editingId === ev.id) handleReset();
  };

  return (
    <div className="space-y-6">
      <datalist id="sekai-character-names">
        {characters.map((c) => (
          <option key={c.id} value={c.name} />
        ))}
      </datalist>

      <datalist id="sekai-credit-names">
        {savedStaffNames.map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>

      <form onSubmit={handleSubmitStory} className="space-y-5">
        {/* 1. THÔNG TIN CHUNG */}
        <section className="bg-surface border-[1.5px] border-border rounded-2xl p-4 md:p-5 sekai-shadow space-y-4">
          <div className="flex items-center justify-between gap-2 flex-wrap border-b border-border pb-3">
            <div>
              <h2 className="text-base font-extrabold">
                {editingId
                  ? `✏️ Đang chỉnh sửa Story: ${editingId}`
                  : "1. Tạo Story / Event mới"}
              </h2>
              <p className="text-xs text-muted">
                Bấm Hoàn tất ở cuối trang để lưu thẳng lên Database Supabase
              </p>
            </div>
            <button
              type="button"
              onClick={handleReset}
              className="px-3.5 py-1.5 rounded-full text-xs font-bold border border-border bg-surface-alt hover:border-accent transition"
            >
              {editingId ? "✕ Hủy sửa (Tạo mới)" : "🔄 Làm mới Form"}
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
                onChange={(e) => updateField("id", e.target.value)}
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
                onChange={(e) => updateField("number", e.target.value)}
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
                onChange={(e) => updateField("unit", e.target.value)}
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
                onChange={(e) => updateField("type", e.target.value)}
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
                onChange={(e) => updateField("title", e.target.value)}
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
                onChange={(e) => updateField("jpTitle", e.target.value)}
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
                onChange={(e) => updateField("date", e.target.value)}
                placeholder="2020"
                className="w-full px-3 py-2 rounded-xl text-xs border-[1.5px] border-border bg-surface-alt outline-none focus:border-accent"
              />
            </div>

            <div className="flex items-end pb-1.5">
              <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-bold select-none">
                <input
                  type="checkbox"
                  checked={form.keyStory}
                  onChange={(e) => updateField("keyStory", e.target.checked)}
                  className="w-4 h-4 accent-[var(--accent)] rounded"
                />
                <span>✦ Là Key Story</span>
              </label>
            </div>
          </div>

          {/* Link ảnh với Dropdown chọn từ Cloudinary */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
            <CloudinaryImageField
              label="Link Banner (5:2)"
              folder="web_sekai/banner_images"
              value={form.banner}
              onChange={(url) => updateField("banner", url)}
              dropdownAlign="left"
              previewHeightClass="h-16"
            />
            <CloudinaryImageField
              label="Link Background (16:9)"
              folder="web_sekai/bg_image"
              value={form.bgImage}
              onChange={(url) => updateField("bgImage", url)}
              dropdownAlign="left"
              previewHeightClass="h-16"
            />
            <CloudinaryImageField
              label="Link Logo Event"
              folder="web_sekai/event_logo"
              value={form.logo}
              onChange={(url) => updateField("logo", url)}
              dropdownAlign="right"
              previewHeightClass="h-16"
            />
          </div>

          {/* Nhạc nền BGM */}
          <div className="p-3.5 rounded-xl bg-surface-alt border border-border space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div>
                <div className="text-xs font-extrabold">
                  🎵 Nhạc nền BGM của Event (.ogg / .mp3)
                </div>
                <div className="text-[11px] text-muted">
                  Tự động phát lặp lại ở trang chủ và tắt ngay khi bấm vào đọc
                  Story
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
                  {uploadingBgm
                    ? "⏳ Đang tải nhạc lên..."
                    : "📤 Upload file .ogg"}
                </label>

                <button
                  type="button"
                  onClick={handleToggleBgmPicker}
                  className="px-3.5 py-1.5 rounded-full text-xs font-bold border border-border bg-surface hover:border-accent hover:text-accent transition"
                >
                  {bgmPickerOpen ? "✕ Đóng kho BGM" : "🎵 Chọn từ kho BGM"}
                </button>
              </div>
            </div>

            {bgmPickerOpen && (
              <div className="p-2.5 rounded-xl bg-surface border border-border max-h-48 overflow-y-auto unit-scrollbar space-y-1.5">
                {loadingBgmList ? (
                  <p className="text-xs text-muted text-center py-3">
                    ⏳ Đang tải danh sách nhạc từ Cloudinary...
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
                        updateField("bgm", item.secure_url);
                        if (!form.bgmTitle.trim()) {
                          updateField("bgmTitle", item.display_name);
                        }
                        setBgmPickerOpen(false);
                      }}
                      className="w-full text-left px-3 py-2 rounded-lg text-xs font-bold bg-surface-alt hover:bg-accent-soft hover:text-accent flex items-center justify-between gap-2 transition"
                    >
                      <span className="truncate">🎵 {item.display_name}</span>
                      <span className="text-[10px] text-muted shrink-0">
                        Chọn
                      </span>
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
                  onChange={(e) => updateField("bgm", e.target.value)}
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
                  onChange={(e) => updateField("bgmTitle", e.target.value)}
                  placeholder="Ví dụ: needLe (Inst.)"
                  className="w-full px-3 py-2 rounded-lg text-xs border border-border bg-surface outline-none focus:border-accent"
                />
              </div>
            </div>

            {form.bgm && (
              <div className="pt-1">
                <audio
                  controls
                  loop
                  preload="none"
                  src={resolveAudioUrl(form.bgm)}
                  className="w-full h-9"
                />
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-muted mb-1">
              Tóm tắt nội dung (summary)
            </label>
            <textarea
              rows={3}
              value={form.summary}
              onChange={(e) => updateField("summary", e.target.value)}
              placeholder="Nhập đoạn tóm tắt ngắn cho Story..."
              className="w-full px-3 py-2 rounded-xl text-xs border-[1.5px] border-border bg-surface-alt outline-none focus:border-accent leading-relaxed"
            />
          </div>
        </section>

        {/* 2. CHAPTERS + CREDITS TỪNG TẬP */}
        <section className="bg-surface border-[1.5px] border-border rounded-2xl p-4 md:p-5 sekai-shadow space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap border-b border-border pb-3">
            <div>
              <h2 className="text-base font-extrabold">
                2. Danh sách Chapter & Credits từng tập ({form.chapters.length}{" "}
                tập)
              </h2>
              <p className="text-xs text-muted">
                Tối thiểu 1 tập. Ô EP hỗ trợ số (1, 2) hoặc chữ (OP, LN...).
              </p>
            </div>
            <button
              type="button"
              onClick={handleAddChapter}
              className="px-4 py-2 rounded-full text-xs font-extrabold bg-accent text-white hover:brightness-105 transition"
            >
              + Thêm Chapter
            </button>
          </div>

          <div className="space-y-3">
            {form.chapters.map((ch, idx) => {
              const chCredits = ch.credits || createEmptyCredits();

              return (
                <div
                  key={idx}
                  className="p-3.5 rounded-xl bg-surface-alt border-[1.5px] border-border space-y-3"
                >
                  <div className="grid grid-cols-1 md:grid-cols-[90px_1fr_1fr_auto] gap-2.5 items-center">
                    <input
                      type="text"
                      value={ch.ep}
                      onChange={(e) =>
                        handleUpdateChapter(idx, "ep", e.target.value)
                      }
                      placeholder="EP"
                      className="w-full px-3 py-2 rounded-lg text-xs font-bold text-center border border-border bg-surface outline-none focus:border-accent"
                    />
                    <input
                      type="text"
                      value={ch.title}
                      onChange={(e) =>
                        handleUpdateChapter(idx, "title", e.target.value)
                      }
                      placeholder={`Tên tập ${idx + 1}...`}
                      className="w-full px-3 py-2 rounded-lg text-xs border border-border bg-surface outline-none focus:border-accent"
                    />
                    <input
                      type="text"
                      value={ch.youtube}
                      onChange={(e) =>
                        handleUpdateChapter(idx, "youtube", e.target.value)
                      }
                      placeholder="https://youtu.be/..."
                      className="w-full px-3 py-2 rounded-lg text-xs border border-border bg-surface outline-none focus:border-accent"
                    />
                    <button
                      type="button"
                      disabled={form.chapters.length <= 1}
                      onClick={() => handleRemoveChapter(idx)}
                      className="px-3 py-2 rounded-lg text-xs font-bold border border-rose-500/30 text-rose-500 hover:bg-rose-500 hover:text-white disabled:opacity-35 disabled:cursor-not-allowed transition"
                      title="Xóa tập này"
                    >
                      🗑️
                    </button>
                  </div>

                  <div className="pt-2.5 border-t border-dashed border-border space-y-2">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="text-[11px] font-extrabold text-muted">
                        🎬 Credits tập {ch.ep || idx + 1}:
                      </span>

                      <div className="flex items-center gap-1.5 flex-wrap">
                        {idx > 0 && (
                          <button
                            type="button"
                            onClick={() => handleCopyFromPrevChapter(idx)}
                            className="px-2.5 py-1 rounded-full text-[11px] font-bold border border-border bg-surface hover:border-accent hover:text-accent transition"
                          >
                            ↳ Giống tập trên
                          </button>
                        )}
                        {form.chapters.length > 1 && idx === 0 && (
                          <button
                            type="button"
                            onClick={() => handleApplyCreditsToAll(0)}
                            className="px-2.5 py-1 rounded-full text-[11px] font-bold border border-accent/50 bg-accent-soft text-accent hover:bg-accent hover:text-white transition"
                          >
                            📋 Áp dụng cho tất cả tập
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
                      {CREDIT_FIELDS.map((cf) => (
                        <div key={cf.key}>
                          <label className="block text-[10px] font-bold text-muted mb-0.5">
                            {cf.label}
                          </label>
                          <input
                            type="text"
                            list="sekai-credit-names"
                            value={chCredits[cf.key] || ""}
                            onChange={(e) =>
                              handleUpdateChapterCredit(
                                idx,
                                cf.key,
                                e.target.value
                              )
                            }
                            placeholder={cf.placeholder}
                            className="w-full px-2.5 py-1.5 rounded-lg text-xs border border-border bg-surface outline-none focus:border-accent"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 3. CARDS */}
        <section className="bg-surface border-[1.5px] border-border rounded-2xl p-4 md:p-5 sekai-shadow space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap border-b border-border pb-3">
            <div>
              <h2 className="text-base font-extrabold">
                3. Danh sách Thẻ / Cards ({form.cards.length} thẻ)
              </h2>
              <p className="text-xs text-muted">Tối thiểu 1 thẻ.</p>
            </div>
            <button
              type="button"
              onClick={handleAddCard}
              className="px-4 py-2 rounded-full text-xs font-extrabold bg-accent text-white hover:brightness-105 transition"
            >
              + Thêm Thẻ (Card)
            </button>
          </div>

          <div className="space-y-3.5">
            {form.cards.map((card, idx) => (
              <div
                key={idx}
                className="p-3.5 rounded-xl bg-surface-alt border-[1.5px] border-border space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-accent-soft text-accent">
                    Thẻ #{idx + 1}
                  </span>
                  <button
                    type="button"
                    disabled={form.cards.length <= 1}
                    onClick={() => handleRemoveCard(idx)}
                    className="px-3 py-1 rounded-lg text-xs font-bold border border-rose-500/30 text-rose-500 hover:bg-rose-500 hover:text-white disabled:opacity-35 disabled:cursor-not-allowed transition"
                  >
                    🗑️ Xóa thẻ
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <input
                    type="text"
                    list="sekai-character-names"
                    value={card.character}
                    onChange={(e) =>
                      handleUpdateCard(idx, "character", e.target.value)
                    }
                    placeholder="Nhân vật (ví dụ: Asahina Mafuyu)"
                    className="w-full px-3 py-2 rounded-lg text-xs border border-border bg-surface outline-none focus:border-accent"
                  />
                  <input
                    type="text"
                    value={card.title}
                    onChange={(e) =>
                      handleUpdateCard(idx, "title", e.target.value)
                    }
                    placeholder="Tên thẻ..."
                    className="w-full px-3 py-2 rounded-lg text-xs border border-border bg-surface outline-none focus:border-accent"
                  />
                  <select
                    value={card.rarity}
                    onChange={(e) =>
                      handleUpdateCard(idx, "rarity", Number(e.target.value))
                    }
                    className="w-full px-3 py-2 rounded-lg text-xs font-bold border border-border bg-surface outline-none focus:border-accent"
                  >
                    <option value={4}>★★★★ (4 sao)</option>
                    <option value={3}>★★★ (3 sao)</option>
                    <option value={2}>★★ (2 sao)</option>
                    <option value={1}>★ (1 sao)</option>
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <CloudinaryImageField
                    label="Ảnh chưa thức tỉnh (untrained)"
                    folder="web_sekai/cards"
                    value={card.untrained}
                    onChange={(url) => handleUpdateCard(idx, "untrained", url)}
                    placeholder="Dán link hoặc bấm Chọn..."
                    dropdownAlign="left"
                    previewHeightClass="h-20"
                  />

                  <CloudinaryImageField
                    label="Ảnh đã thức tỉnh (trained - bỏ trống nếu 2★)"
                    folder="web_sekai/cards"
                    value={card.trained}
                    onChange={(url) => handleUpdateCard(idx, "trained", url)}
                    placeholder="Dán link hoặc bấm Chọn..."
                    dropdownAlign="right"
                    previewHeightClass="h-20"
                  />

                  <input
                    type="text"
                    value={card.sideStory1}
                    onChange={(e) =>
                      handleUpdateCard(idx, "sideStory1", e.target.value)
                    }
                    placeholder="Link Side Story 1 (tùy chọn)"
                    className="w-full px-3 py-2 rounded-lg text-xs border border-border bg-surface outline-none focus:border-accent"
                  />
                  <input
                    type="text"
                    value={card.sideStory2}
                    onChange={(e) =>
                      handleUpdateCard(idx, "sideStory2", e.target.value)
                    }
                    placeholder="Link Side Story 2 (tùy chọn)"
                    className="w-full px-3 py-2 rounded-lg text-xs border border-border bg-surface outline-none focus:border-accent"
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 4. TÙY CHỌN GỬI THÔNG BÁO CHO TOÀN BỘ THÀNH VIÊN */}
        <section className="bg-surface border-[1.5px] border-border rounded-2xl p-4 md:p-5 sekai-shadow space-y-3">
          <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={sendNotif}
              onChange={(e) => setSendNotif(e.target.checked)}
              className="w-4 h-4 accent-[var(--accent)] rounded"
            />
            <span className="text-sm font-extrabold">
              📢 Gửi thông báo ra mắt / tập mới tới tất cả thành viên khi lưu
            </span>
          </label>

          {sendNotif && (
            <div className="p-3.5 rounded-xl bg-surface-alt border border-border space-y-3">
              {/* Chọn 1 trong 2 mẫu thông báo hoặc tự nhập */}
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setNotifMode("new_event")}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold border transition ${
                    notifMode === "new_event"
                      ? "bg-accent text-white border-accent"
                      : "bg-surface border-border hover:border-accent"
                  }`}
                >
                  ✨ Ra mắt Event mới
                </button>
                <button
                  type="button"
                  onClick={() => setNotifMode("new_chapter")}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold border transition ${
                    notifMode === "new_chapter"
                      ? "bg-accent text-white border-accent"
                      : "bg-surface border-border hover:border-accent"
                  }`}
                >
                  🎬 Cập nhật tập mới
                </button>
                <button
                  type="button"
                  onClick={() => setNotifMode("custom")}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold border transition ${
                    notifMode === "custom"
                      ? "bg-accent text-white border-accent"
                      : "bg-surface border-border hover:border-accent"
                  }`}
                >
                  ✏️ Tự soạn nội dung
                </button>
              </div>

              {notifMode === "new_chapter" && (
                <div className="max-w-xs">
                  <label className="block text-[11px] font-bold text-muted mb-1">
                    Số tập / Tên tập cập nhật (ví dụ: 5 hoặc 5 - 8)
                  </label>
                  <input
                    type="text"
                    value={notifChapterLabel}
                    onChange={(e) => setNotifChapterLabel(e.target.value)}
                    placeholder="Ví dụ: 5"
                    className="w-full px-3 py-2 rounded-lg text-xs border border-border bg-surface outline-none focus:border-accent"
                  />
                </div>
              )}

              {notifMode === "custom" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-bold text-muted mb-1">
                      Tiêu đề thông báo
                    </label>
                    <input
                      type="text"
                      value={customNotifTitle}
                      onChange={(e) => setCustomNotifTitle(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg text-xs border border-border bg-surface outline-none focus:border-accent"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-muted mb-1">
                      Nội dung thông báo
                    </label>
                    <input
                      type="text"
                      value={customNotifMsg}
                      onChange={(e) => setCustomNotifMsg(e.target.value)}
                      placeholder="Nhập nội dung..."
                      className="w-full px-3 py-2 rounded-lg text-xs border border-border bg-surface outline-none focus:border-accent"
                    />
                  </div>
                </div>
              )}

              {/* Xem trước thông báo sẽ hiện ở chuông */}
              <div className="p-2.5 rounded-lg bg-surface border border-dashed border-accent/50 text-xs">
                <span className="font-bold text-muted">Xem trước: </span>
                <strong className="text-accent">{computedNotif.title}</strong> —{" "}
                <span className="font-semibold">{computedNotif.message}</span>
              </div>
            </div>
          )}
        </section>

        {/* NÚT HOÀN TẤT LƯU THẲNG LÊN SUPABASE */}
        <div className="bg-surface border-[1.5px] border-border rounded-2xl p-4 md:p-5 sekai-shadow flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex-1">
            {statusMsg.text ? (
              <p
                className={`text-xs font-bold px-3 py-2 rounded-xl ${
                  statusMsg.type === "error"
                    ? "text-rose-500 bg-rose-500/10"
                    : "text-emerald-600 bg-emerald-500/10"
                }`}
              >
                {statusMsg.text}
              </p>
            ) : (
              <p className="text-xs text-muted">
                Dữ liệu sẽ được lưu trực tiếp lên Supabase và hiển thị ngay cho
                tất cả người dùng.
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full sm:w-auto px-7 py-3 rounded-full text-sm font-black bg-accent text-white hover:brightness-105 disabled:opacity-50 transition shadow-md"
          >
            {saving
              ? "⏳ Đang lưu lên Supabase..."
              : editingId
              ? "💾 Lưu thay đổi Story"
              : "✅ Hoàn tất & Đăng lên Web"}
          </button>
        </div>
      </form>

      {/* DANH SÁCH STORY ĐANG CÓ */}
      <section className="bg-surface border-[1.5px] border-border rounded-2xl p-4 md:p-5 sekai-shadow space-y-3">
        <h3 className="text-sm font-extrabold">
          📚 Danh sách Story hiện có ({events.length}) — Bấm để Sửa / Xóa
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {events.map((ev) => (
            <div
              key={ev.id}
              className="flex items-center justify-between gap-3 p-3 rounded-xl bg-surface-alt border border-border"
            >
              <div className="min-w-0">
                <div className="text-xs font-extrabold truncate">
                  {ev.title}
                </div>
                <div className="text-[11px] text-muted truncate">
                  ID: {ev.id} • {ev.chapters?.length || 0} tập •{" "}
                  {ev.cards?.length || 0} thẻ{" "}
                  {ev.bgm ? "• 🎵 Có BGM" : ""}
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => handleSelectEdit(ev)}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold border border-border bg-surface hover:border-accent hover:text-accent transition"
                >
                  ✏️ Sửa
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteEvent(ev)}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-bold border border-rose-500/30 text-rose-500 hover:bg-rose-500 hover:text-white transition"
                >
                  🗑️
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}