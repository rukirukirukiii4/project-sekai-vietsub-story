import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { useData } from "../contexts/DataContext";
import { UNITS } from "../constants/units";
import { setDynamicAccent } from "../utils/helpers";
import ProfileHeaderCard from "../components/profile/ProfileHeaderCard";
import ProfileInfoPanel from "../components/profile/ProfileInfoPanel";
import ProfileStatsPanel from "../components/profile/ProfileStatsPanel";
import {
  AvatarPickerModal,
  CoverPickerModal,
} from "../components/profile/ProfilePickersModal";

export default function ProfilePage() {
  const navigate = useNavigate();
  const { currentUser, isAdmin, authLoading, updateProfile, getEventProgress } =
    useAuth();
  const { events, characters } = useData();

  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState({ type: "", text: "" });

  const [formValues, setFormValues] = useState({
    displayName: "",
    titleBadge: "",
    favoriteUnit: "",
    oshiCharId: "",
    bio: "",
  });

  const [avatarModalOpen, setAvatarModalOpen] = useState(false);
  const [coverModalOpen, setCoverModalOpen] = useState(false);

  useEffect(() => {
    if (!currentUser) return;
    setFormValues({
      displayName: currentUser.displayName || "",
      titleBadge: currentUser.titleBadge || "",
      favoriteUnit: currentUser.favoriteUnit || "",
      oshiCharId: currentUser.oshiCharId || "",
      bio: currentUser.bio || "",
    });
  }, [currentUser]);

  const coverChar = useMemo(() => {
    const targetId = currentUser?.coverCharId || "miku";
    return (
      characters.find((c) => c.id === targetId) ||
      characters.find((c) => c.id === "miku") ||
      characters[0] ||
      null
    );
  }, [characters, currentUser?.coverCharId]);

  const coverColor = coverChar?.color || "#00ccbb";
  const coverUnit = coverChar ? UNITS[coverChar.unit] : null;
  const oshiChar = characters.find((c) => c.id === currentUser?.oshiCharId);
  const favUnitMeta = currentUser?.favoriteUnit
    ? UNITS[currentUser.favoriteUnit]
    : null;

  useEffect(() => {
    setDynamicAccent(coverColor);
  }, [coverColor]);

  const readingStats = useMemo(() => {
    let totalChapters = 0;
    let watchedChapters = 0;
    let completedEquivalentTotal = 0;
    let completedEvents = 0;
    const activeStories = [];

    const unitKeys = ["ln", "mmj", "vbs", "wxs", "n25", "vs"];
    const byUnit = {};
    unitKeys.forEach((k) => {
      byUnit[k] = { watched: 0, total: 0 };
    });

    events.forEach((ev) => {
      const prog = getEventProgress(ev);
      const eq =
        typeof prog.completedEquivalent === "number"
          ? prog.completedEquivalent
          : prog.watchedCount;
      totalChapters += prog.totalCount;
      watchedChapters += prog.watchedCount;
      completedEquivalentTotal += eq;
      if (prog.totalCount > 0 && prog.percent === 100) completedEvents += 1;
      if (prog.watchedCount > 0 || prog.percent > 0) {
        activeStories.push({ ev, ...prog });
      }
      if (byUnit[ev.unit]) {
        byUnit[ev.unit].total += prog.totalCount;
        byUnit[ev.unit].watched += prog.watchedCount;
      }
    });

    const overallPercent =
      totalChapters > 0
        ? ((completedEquivalentTotal / totalChapters) * 100).toFixed(1)
        : "0.0";

    return {
      totalChapters,
      watchedChapters,
      completedEvents,
      totalEvents: events.length,
      overallPercent,
      byUnit,
      activeStories: activeStories.slice(0, 6),
    };
  }, [events, getEventProgress]);

  if (authLoading) {
    return (
      <div className="py-16 text-center text-sm font-bold text-muted">
        Đang tải trang cá nhân...
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="max-w-lg mx-auto my-10 p-8 rounded-2xl bg-surface border-[1.5px] border-dashed border-border text-center sekai-shadow space-y-4">
        <h1 className="text-xl font-black">Bạn chưa đăng nhập</h1>
        <p className="text-sm text-muted">
          Hãy đăng nhập bằng tài khoản Google ở góc trên bên phải để mở và tùy
          chỉnh Trang cá nhân của riêng bạn!
        </p>
        <button
          type="button"
          onClick={() => navigate("/")}
          className="px-5 py-2.5 rounded-full text-xs font-extrabold bg-accent text-white"
        >
          Quay lại trang chủ
        </button>
      </div>
    );
  }

  const handleFormChange = (field, value) => {
    setFormValues((prev) => ({ ...prev, [field]: value }));
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaveMsg({ type: "", text: "" });
    if (!formValues.displayName.trim()) {
      setSaveMsg({ type: "error", text: "Tên hiển thị không được để trống!" });
      return;
    }

    setSaving(true);
    const res = await updateProfile(formValues);
    setSaving(false);

    if (!res.ok) {
      setSaveMsg({ type: "error", text: "Lỗi lưu: " + res.message });
      return;
    }

    setEditing(false);
    setSaveMsg({ type: "success", text: "Đã cập nhật hồ sơ cá nhân!" });
    setTimeout(() => setSaveMsg({ type: "", text: "" }), 2500);
  };

  const handleSelectCoverChar = async (charId) => {
    setCoverModalOpen(false);
    const res = await updateProfile({ coverCharId: charId });
    if (!res.ok) alert("Lỗi đổi ảnh bìa: " + res.message);
  };

  const handleSelectAvatarUrl = async (url) => {
    setAvatarModalOpen(false);
    const res = await updateProfile({ avatarUrl: url });
    if (!res.ok) alert("Lỗi đổi avatar: " + res.message);
  };

  return (
    <div
      className="relative rounded-[24px] p-3 sm:p-5 transition-colors duration-300"
      style={{
        background: `linear-gradient(165deg, ${coverColor}2e 0%, ${coverColor}12 45%, transparent 100%)`,
        border: `1.5px solid ${coverColor}44`,
      }}
    >
      <div className="mb-4 flex items-center justify-between gap-3 flex-wrap">
        <button
          type="button"
          onClick={() => navigate("/")}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold border-[1.5px] border-border bg-surface hover:border-accent hover:text-accent transition sekai-shadow"
        >
          <span>Quay lại trang chủ</span>
        </button>

        {saveMsg.text && (
          <span
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold ${
              saveMsg.type === "error"
                ? "bg-rose-500/15 text-rose-500"
                : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
            }`}
          >
            {saveMsg.text}
          </span>
        )}
      </div>

      <ProfileHeaderCard
        currentUser={currentUser}
        isAdmin={isAdmin}
        coverChar={coverChar}
        coverColor={coverColor}
        coverUnit={coverUnit}
        editing={editing}
        onToggleEdit={() => setEditing((prev) => !prev)}
        onOpenCoverModal={() => setCoverModalOpen(true)}
        onOpenAvatarModal={() => setAvatarModalOpen(true)}
        formValues={formValues}
        onFormChange={handleFormChange}
        characters={characters}
        saving={saving}
        onSubmitProfile={handleSaveProfile}
      />

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.4fr] gap-5 items-start">
        <ProfileInfoPanel
          currentUser={currentUser}
          coverChar={coverChar}
          coverColor={coverColor}
          oshiChar={oshiChar}
          favUnitMeta={favUnitMeta}
        />

        <ProfileStatsPanel
          readingStats={readingStats}
          onOpenEvent={(eventId) => navigate(`/event/${eventId}`)}
        />
      </div>

      <AvatarPickerModal
        isOpen={avatarModalOpen}
        onClose={() => setAvatarModalOpen(false)}
        currentUser={currentUser}
        characters={characters}
        onSelectAvatarUrl={handleSelectAvatarUrl}
      />

      <CoverPickerModal
        isOpen={coverModalOpen}
        onClose={() => setCoverModalOpen(false)}
        coverCharId={coverChar?.id}
        characters={characters}
        onSelectCoverChar={handleSelectCoverChar}
      />
    </div>
  );
}