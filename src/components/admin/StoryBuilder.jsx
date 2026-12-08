import { useState, useMemo } from "react";
import { useData } from "../../contexts/DataContext";
import StoryGeneralForm from "./story/StoryGeneralForm";
import StoryChaptersEditor from "./story/StoryChaptersEditor";
import StoryCardsEditor from "./story/StoryCardsEditor";
import StoryNotificationBox from "./story/StoryNotificationBox";
import StoryListPanel from "./story/StoryListPanel";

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

  const [sendNotif, setSendNotif] = useState(false);
  const [notifMode, setNotifMode] = useState("new_event");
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

  const handleSelectEdit = (ev) => {
    setEditingId(ev.id);
    setStatusMsg({ type: "", text: "" });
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

  const handleCopyFromPrev = (index) => {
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

  const handleApplyToAll = (sourceIndex) => {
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
        text: "Vui lòng nhập đầy đủ ID Story và Tên tiếng Việt.",
      });
      return;
    }
    if (isDuplicateId) {
      setStatusMsg({
        type: "error",
        text: `ID "${cleanId}" đã tồn tại. Hãy đổi ID khác hoặc bấm Sửa ở danh sách bên dưới.`,
      });
      return;
    }
    if (form.chapters.some((c) => !c.title.trim())) {
      setStatusMsg({ type: "error", text: "Có tập Chapter chưa nhập tiêu đề." });
      return;
    }
    if (form.cards.some((c) => !c.character.trim() || !c.title.trim())) {
      setStatusMsg({
        type: "error",
        text: "Có Thẻ (Card) chưa nhập tên nhân vật hoặc tên thẻ.",
      });
      return;
    }
    if (sendNotif && !computedNotif.message) {
      setStatusMsg({
        type: "error",
        text: "Vui lòng nhập nội dung thông báo trước khi gửi.",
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

    let notifInfo = "";
    if (sendNotif) {
      const notifRes = await broadcastNotification({
        type: computedNotif.type,
        title: computedNotif.title,
        message: computedNotif.message,
        link: `/event/${cleanId}`,
      });
      notifInfo = notifRes.ok
        ? ` • Đã gửi thông báo tới ${notifRes.count} thành viên.`
        : ` (Lỗi gửi thông báo: ${notifRes.message})`;
      setSendNotif(false);
    }

    setSaving(false);
    setStatusMsg({
      type: "success",
      text: editingId
        ? `✓ Đã cập nhật "${cleanTitle}" lên website.${notifInfo}`
        : `✓ Đã đăng mới "${cleanTitle}" lên website.${notifInfo}`,
    });

    if (!editingId) setForm(createInitialForm());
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
        <StoryGeneralForm
          form={form}
          editingId={editingId}
          isDuplicateId={isDuplicateId}
          onUpdateField={updateField}
          onReset={handleReset}
        />

        <StoryChaptersEditor
          chapters={form.chapters}
          onAddChapter={handleAddChapter}
          onUpdateChapter={handleUpdateChapter}
          onUpdateChapterCredit={handleUpdateChapterCredit}
          onCopyFromPrev={handleCopyFromPrev}
          onApplyToAll={handleApplyToAll}
          onRemoveChapter={handleRemoveChapter}
        />

        <StoryCardsEditor
          cards={form.cards}
          onAddCard={handleAddCard}
          onUpdateCard={handleUpdateCard}
          onRemoveCard={handleRemoveCard}
        />

        <StoryNotificationBox
          sendNotif={sendNotif}
          onToggleSendNotif={setSendNotif}
          notifMode={notifMode}
          onNotifModeChange={setNotifMode}
          notifChapterLabel={notifChapterLabel}
          onNotifChapterLabelChange={setNotifChapterLabel}
          customNotifTitle={customNotifTitle}
          onCustomTitleChange={setCustomNotifTitle}
          customNotifMsg={customNotifMsg}
          onCustomMsgChange={setCustomNotifMsg}
          computedNotif={computedNotif}
        />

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
              ? "Đang lưu lên Supabase..."
              : editingId
              ? "Lưu thay đổi Story"
              : "Hoàn tất & Đăng lên Web"}
          </button>
        </div>
      </form>

      <StoryListPanel
        events={events}
        onEdit={handleSelectEdit}
        onDelete={handleDeleteEvent}
      />
    </div>
  );
}