import { useState, useEffect, useMemo } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { useAuth } from "../contexts/AuthContext";
import { useData } from "../contexts/DataContext";
import { UNITS } from "../constants/units";
import { setDynamicAccent, resolveImageUrl } from "../utils/helpers";
import FriendsSection from "../components/profile/FriendsSection";

export default function ProfilePage() {
  const navigate = useNavigate();
  const { userId } = useParams();
  const { currentUser, authLoading, updateProfile, getEventProgress } =
    useAuth();
  const { events, characters } = useData();

  const isOwnProfile = !userId || userId === currentUser?.id;

  const [viewedFriend, setViewedFriend] = useState(null);
  const [loadingFriend, setLoadingFriend] = useState(false);

  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState({ type: "", text: "" });

  const [displayName, setDisplayName] = useState("");
  const [titleBadge, setTitleBadge] = useState("");
  const [favoriteUnit, setFavoriteUnit] = useState("");
  const [oshiCharId, setOshiCharId] = useState("");
  const [bio, setBio] = useState("");

  const [avatarModalOpen, setAvatarModalOpen] = useState(false);
  const [coverModalOpen, setCoverModalOpen] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [copiedId, setCopiedId] = useState(false);

  // Nếu đang xem trang của bạn bè (/profile/:userId) -> tải thông tin người đó
  useEffect(() => {
    if (isOwnProfile) {
      setViewedFriend(null);
      return;
    }
    if (!currentUser || !userId) return;

    let cancelled = false;
    setLoadingFriend(true);
    supabase
      .from("profiles")
      .select(
        "id, display_name, avatar_url, role, cover_char_id, bio, title_badge, favorite_unit, oshi_char_id, game_id, created_at"
      )
      .eq("id", userId)
      .maybeSingle()
      .then(({ data }) => {
        if (cancelled) return;
        if (data) {
          setViewedFriend({
            id: data.id,
            displayName: data.display_name || "Thành viên",
            avatarUrl: data.avatar_url || "",
            role: data.role || "guest",
            coverCharId: data.cover_char_id || "miku",
            bio: data.bio || "",
            titleBadge: data.title_badge || "",
            favoriteUnit: data.favorite_unit || "",
            oshiCharId: data.oshi_char_id || "",
            gameId: data.game_id || "",
            createdAt: data.created_at,
          });
        } else {
          setViewedFriend(null);
        }
        setLoadingFriend(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isOwnProfile, userId, currentUser]);

  const profileUser = isOwnProfile ? currentUser : viewedFriend;
  const profileIsAdmin = profileUser?.role === "admin";

  useEffect(() => {
    if (!currentUser || !isOwnProfile) return;
    setDisplayName(currentUser.displayName || "");
    setTitleBadge(currentUser.titleBadge || "");
    setFavoriteUnit(currentUser.favoriteUnit || "");
    setOshiCharId(currentUser.oshiCharId || "");
    setBio(currentUser.bio || "");
  }, [currentUser, isOwnProfile]);

  const coverChar = useMemo(() => {
    const targetId = profileUser?.coverCharId || "miku";
    return (
      characters.find((c) => c.id === targetId) ||
      characters.find((c) => c.id === "miku") ||
      characters[0] ||
      null
    );
  }, [characters, profileUser?.coverCharId]);

  const coverColor = coverChar?.color || "#00ccbb";
  const coverUnit = coverChar ? UNITS[coverChar.unit] : null;
  const oshiChar = characters.find((c) => c.id === profileUser?.oshiCharId);
  const favUnitMeta = profileUser?.favoriteUnit
    ? UNITS[profileUser.favoriteUnit]
    : null;

  useEffect(() => {
    setDynamicAccent(coverColor);
  }, [coverColor]);

  const readingStats = useMemo(() => {
    let totalChapters = 0;
    let watchedChapters = 0;
    let completedEvents = 0;
    const activeStories = [];

    const unitKeys = ["ln", "mmj", "vbs", "wxs", "n25", "vs"];
    const byUnit = {};
    unitKeys.forEach((k) => {
      byUnit[k] = { watched: 0, total: 0 };
    });

    events.forEach((ev) => {
      const prog = getEventProgress(ev);
      totalChapters += prog.totalCount;
      watchedChapters += prog.watchedCount;
      if (prog.totalCount > 0 && prog.percent === 100) {
        completedEvents += 1;
      }
      if (prog.watchedCount > 0) {
        activeStories.push({ ev, ...prog });
      }
      if (byUnit[ev.unit]) {
        byUnit[ev.unit].total += prog.totalCount;
        byUnit[ev.unit].watched += prog.watchedCount;
      }
    });

    const overallPercent =
      totalChapters > 0
        ? ((watchedChapters / totalChapters) * 100).toFixed(1)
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

  if (authLoading || loadingFriend) {
    return (
      <div className="py-16 text-center text-sm font-bold text-muted">
        ⏳ Đang tải trang cá nhân...
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="max-w-lg mx-auto my-10 p-8 rounded-2xl bg-surface border-[1.5px] border-dashed border-border text-center sekai-shadow space-y-4">
        <div className="text-4xl">👤</div>
        <h1 className="text-xl font-black">Bạn chưa đăng nhập</h1>
        <p className="text-sm text-muted">
          Hãy đăng nhập bằng tài khoản Google ở góc trên bên phải để mở Trang cá
          nhân và kết bạn nhé!
        </p>
        <button
          type="button"
          onClick={() => navigate("/")}
          className="px-5 py-2.5 rounded-full text-xs font-extrabold bg-accent text-white"
        >
          ← Quay lại trang chủ
        </button>
      </div>
    );
  }

  if (!profileUser) {
    return (
      <div className="max-w-lg mx-auto my-10 p-8 rounded-2xl bg-surface border-[1.5px] border-dashed border-border text-center sekai-shadow space-y-4">
        <p className="text-sm text-muted">Không tìm thấy hồ sơ người dùng này.</p>
        <button
          type="button"
          onClick={() => navigate("/profile")}
          className="px-5 py-2.5 rounded-full text-xs font-extrabold bg-accent text-white"
        >
          ← Về trang cá nhân của bạn
        </button>
      </div>
    );
  }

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

  const handleUploadCustomAvatar = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (file.size > 3 * 1024 * 1024) {
      alert("Ảnh đại diện tối đa 3MB thôi nhé!");
      return;
    }

    const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
    const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;
    if (!cloudName || !uploadPreset) {
      alert("Thiếu cấu hình Cloudinary trong .env!");
      return;
    }

    setUploadingAvatar(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("upload_preset", uploadPreset);
      fd.append("asset_folder", "web_sekai/user_avatars");

      const res = await fetch(
        `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
        { method: "POST", body: fd }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error?.message || "Upload thất bại.");

      await updateProfile({ avatarUrl: data.secure_url });
      setAvatarModalOpen(false);
    } catch (err) {
      alert("Lỗi upload avatar: " + err.message);
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaveMsg({ type: "", text: "" });
    if (!displayName.trim()) {
      setSaveMsg({ type: "error", text: "Tên hiển thị không được để trống!" });
      return;
    }

    setSaving(true);
    const res = await updateProfile({
      displayName,
      titleBadge,
      favoriteUnit,
      oshiCharId,
      bio,
    });
    setSaving(false);

    if (!res.ok) {
      setSaveMsg({ type: "error", text: "Lỗi lưu: " + res.message });
      return;
    }

    setEditing(false);
    setSaveMsg({ type: "success", text: "✓ Đã cập nhật hồ sơ cá nhân!" });
    setTimeout(() => setSaveMsg({ type: "", text: "" }), 2500);
  };

  const handleCopyFriendId = async () => {
    if (!profileUser.gameId) return;
    try {
      await navigator.clipboard.writeText(profileUser.gameId);
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 1600);
    } catch {
      // ignore
    }
  };

  const joinDateText = profileUser.createdAt
    ? new Date(profileUser.createdAt).toLocaleDateString("vi-VN")
    : "—";

  return (
    <div
      className="relative rounded-[24px] p-3 sm:p-5 transition-colors duration-300"
      style={{
        background: `linear-gradient(165deg, ${coverColor}2e 0%, ${coverColor}12 45%, transparent 100%)`,
        border: `1.5px solid ${coverColor}44`,
      }}
    >
      {/* Thanh trên cùng */}
      <div className="mb-4 flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate(isOwnProfile ? "/" : "/profile")}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold border-[1.5px] border-border bg-surface hover:border-accent hover:text-accent transition sekai-shadow"
          >
            <span>
              {isOwnProfile
                ? "← Quay lại trang chủ"
                : "← Về trang cá nhân của bạn"}
            </span>
          </button>
        </div>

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

      {/* KHUNG THẺ HỒ SƠ CHÍNH */}
      <section className="rounded-[20px] overflow-hidden bg-surface border-[1.5px] border-border sekai-shadow mb-5">
        {/* 1. ẢNH BÌA CHỌN NHÂN VẬT */}
        <div
          className="relative h-48 sm:h-60 overflow-hidden select-none caret-transparent"
          style={{
            background: `linear-gradient(135deg, ${coverColor}38 0%, ${coverColor}aa 100%)`,
          }}
        >
          <div
            className="absolute inset-0 z-[1] pointer-events-none"
            style={{
              background:
                "linear-gradient(to top, rgba(15,23,42,0.45) 0%, transparent 55%)",
            }}
          />

          {coverChar && (
            <div
              aria-hidden="true"
              className="absolute left-5 bottom-2 z-[2] font-black text-4xl sm:text-6xl lg:text-7xl tracking-wider uppercase opacity-45 pointer-events-none select-none caret-transparent whitespace-nowrap drop-shadow-[0_2px_10px_rgba(0,0,0,0.22)]"
              style={{ color: "#ffffff" }}
            >
              {coverChar.enName || coverChar.name}
            </div>
          )}

          {coverUnit?.logo && (
            <div className="absolute top-3.5 left-4 z-10 pointer-events-none">
              <img
                src={resolveImageUrl(coverUnit.logo)}
                alt={coverUnit.name}
                className="h-8 sm:h-10 w-auto max-w-[160px] object-contain drop-shadow-sm dark:drop-shadow-[0_0_8px_rgba(255,255,255,0.5)]"
              />
            </div>
          )}

          {coverChar?.portrait && (
            <img
              src={resolveImageUrl(coverChar.portrait)}
              alt={coverChar.name}
              className="absolute right-2 sm:right-8 -bottom-4 z-[5] h-[125%] w-auto max-w-none object-contain object-top pointer-events-none drop-shadow-[0_10px_24px_rgba(0,0,0,0.28)]"
            />
          )}

          {isOwnProfile && (
            <button
              type="button"
              onClick={() => setCoverModalOpen(true)}
              className="absolute top-3.5 right-3.5 z-20 px-3.5 py-1.5 rounded-full text-xs font-extrabold bg-slate-900/70 hover:bg-slate-900 text-white backdrop-blur-sm border border-white/25 transition shadow-md"
            >
              🎨 Đổi ảnh bìa
            </button>
          )}
        </div>

        {/* 2. DẢI AVATAR + TÊN + NÚT CHỈNH SỬA */}
        <div className="px-5 pb-5 pt-2 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="flex flex-col sm:flex-row sm:items-end gap-4">
            <div className="relative -mt-14 sm:-mt-16 z-20 shrink-0 self-start">
              <div
                className="w-24 h-24 sm:w-28 sm:h-28 rounded-full p-1 bg-surface shadow-xl"
                style={{ boxShadow: `0 0 0 3px ${coverColor}` }}
              >
                {profileUser.avatarUrl ? (
                  <img
                    src={resolveImageUrl(profileUser.avatarUrl)}
                    alt={profileUser.displayName}
                    referrerPolicy="no-referrer"
                    className="w-full h-full rounded-full object-cover"
                  />
                ) : (
                  <div
                    className="w-full h-full rounded-full flex items-center justify-center text-white font-black text-3xl"
                    style={{ backgroundColor: coverColor }}
                  >
                    {profileUser.displayName.charAt(0).toUpperCase()}
                  </div>
                )}
              </div>

              {isOwnProfile && (
                <button
                  type="button"
                  onClick={() => setAvatarModalOpen(true)}
                  className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-accent text-white border-2 border-surface shadow-md flex items-center justify-center text-xs hover:scale-110 transition"
                  title="Đổi ảnh đại diện"
                >
                  📷
                </button>
              )}
            </div>

            <div className="space-y-1 pb-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-black">
                  {profileUser.displayName}
                </h1>
                {profileIsAdmin ? (
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black bg-amber-400 text-slate-900">
                    ★ ADMIN
                  </span>
                ) : (
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-surface-alt border border-border text-muted">
                    Thành viên
                  </span>
                )}
                {profileUser.titleBadge && (
                  <span
                    className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold text-white"
                    style={{ backgroundColor: coverColor }}
                  >
                    ✦ {profileUser.titleBadge}
                  </span>
                )}
              </div>
              {isOwnProfile && (
                <p className="text-xs text-muted">{profileUser.email}</p>
              )}
            </div>
          </div>

          {isOwnProfile && (
            <button
              type="button"
              onClick={() => setEditing((prev) => !prev)}
              className={`self-start sm:self-end px-4 py-2 rounded-full text-xs font-extrabold border-[1.5px] transition ${
                editing
                  ? "border-rose-500/40 text-rose-500 bg-rose-500/10"
                  : "border-accent text-accent bg-accent-soft hover:bg-accent hover:text-white"
              }`}
            >
              {editing ? "✕ Đóng chỉnh sửa" : "✏️ Chỉnh sửa hồ sơ"}
            </button>
          )}
        </div>

        {/* FORM CHỈNH SỬA THÔNG TIN CÁ NHÂN (ID tự tạo ngẫu nhiên nên không nhập tay) */}
        {isOwnProfile && editing && (
          <form
            onSubmit={handleSaveProfile}
            className="mx-5 mb-5 p-4 rounded-2xl bg-surface-alt border-[1.5px] border-border space-y-3"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-muted mb-1">
                  Tên hiển thị *
                </label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl text-xs border border-border bg-surface outline-none focus:border-accent"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-muted mb-1">
                  Danh hiệu / Biệt danh
                </label>
                <input
                  type="text"
                  value={titleBadge}
                  onChange={(e) => setTitleBadge(e.target.value)}
                  placeholder="Ví dụ: Wonderhoy~!"
                  maxLength={35}
                  className="w-full px-3 py-2 rounded-xl text-xs border border-border bg-surface outline-none focus:border-accent"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-muted mb-1">
                  Nhóm nhạc yêu thích
                </label>
                <select
                  value={favoriteUnit}
                  onChange={(e) => setFavoriteUnit(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl text-xs font-bold border border-border bg-surface outline-none focus:border-accent"
                >
                  <option value="">-- Chưa chọn --</option>
                  {Object.entries(UNITS)
                    .filter(([k]) => k !== "all" && k !== "mixed")
                    .map(([k, info]) => (
                      <option key={k} value={k}>
                        {info.name}
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-muted mb-1">
                  Oshi (Nhân vật yêu thích)
                </label>
                <select
                  value={oshiCharId}
                  onChange={(e) => setOshiCharId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl text-xs font-bold border border-border bg-surface outline-none focus:border-accent"
                >
                  <option value="">-- Chưa chọn --</option>
                  {characters.map((ch) => (
                    <option key={ch.id} value={ch.id}>
                      {ch.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-muted mb-1">
                Giới thiệu bản thân
              </label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Chia sẻ đôi dòng về bạn, bài hát yêu thích, Event tâm đắc..."
                maxLength={400}
                className="w-full px-3 py-2 rounded-xl text-xs border border-border bg-surface outline-none focus:border-accent leading-relaxed"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2 rounded-full text-xs font-black bg-accent text-white hover:brightness-105 disabled:opacity-50 transition"
              >
                {saving ? "⏳ Đang lưu..." : "💾 Lưu thay đổi"}
              </button>
            </div>
          </form>
        )}
      </section>

      {/* PHẦN DƯỚI: THÔNG TIN CÁ NHÂN (+ TIẾN ĐỘ ĐỌC NẾU LÀ HỒ SƠ CỦA MÌNH) */}
      <div
        className={`grid grid-cols-1 gap-5 items-start ${
          isOwnProfile ? "lg:grid-cols-[1fr_1.4fr]" : ""
        }`}
      >
        <section className="rounded-2xl bg-surface border-[1.5px] border-border p-5 sekai-shadow space-y-4">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-accent flex items-center gap-2">
            <span>🪪</span>
            <span>Thông tin cá nhân</span>
          </h2>

          <div className="p-3.5 rounded-xl bg-surface-alt border border-border text-xs sm:text-[13px] leading-relaxed">
            {profileUser.bio ? (
              profileUser.bio
            ) : (
              <span className="text-muted italic">
                Chưa có lời giới thiệu.
              </span>
            )}
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-surface-alt border border-border">
              <span className="font-bold text-muted">ID Kết bạn</span>
              {profileUser.gameId ? (
                <button
                  type="button"
                  onClick={handleCopyFriendId}
                  className="inline-flex items-center gap-1.5 font-mono font-black text-accent hover:brightness-110 transition"
                  title="Bấm để copy ID kết bạn"
                >
                  <span>{profileUser.gameId}</span>
                  <span className="text-[11px]">
                    {copiedId ? "✓ Đã copy" : "📋"}
                  </span>
                </button>
              ) : (
                <span className="text-muted">—</span>
              )}
            </div>

            <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-surface-alt border border-border">
              <span className="font-bold text-muted">Nhóm yêu thích</span>
              {favUnitMeta ? (
                favUnitMeta.logo ? (
                  <img
                    src={resolveImageUrl(favUnitMeta.logo)}
                    alt={favUnitMeta.name}
                    className="h-5 w-auto object-contain bg-white/90 px-2 py-0.5 rounded"
                  />
                ) : (
                  <span
                    className="font-extrabold"
                    style={{ color: favUnitMeta.color }}
                  >
                    {favUnitMeta.name}
                  </span>
                )
              ) : (
                <span className="text-muted">Chưa chọn</span>
              )}
            </div>

            <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-surface-alt border border-border">
              <span className="font-bold text-muted">Oshi</span>
              {oshiChar ? (
                <span className="inline-flex items-center gap-2 font-extrabold">
                  {oshiChar.avatar && (
                    <img
                      src={resolveImageUrl(oshiChar.avatar)}
                      alt={oshiChar.name}
                      className="w-6 h-6 rounded-full object-cover border border-border"
                    />
                  )}
                  <span style={{ color: oshiChar.color }}>{oshiChar.name}</span>
                </span>
              ) : (
                <span className="text-muted">Chưa chọn</span>
              )}
            </div>

            <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-surface-alt border border-border">
              <span className="font-bold text-muted">Ảnh bìa hiện tại</span>
              <span className="font-extrabold" style={{ color: coverColor }}>
                {coverChar?.name || "Hatsune Miku"}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-surface-alt border border-border">
              <span className="font-bold text-muted">Ngày tham gia</span>
              <span className="font-bold">{joinDateText}</span>
            </div>
          </div>
        </section>

        {isOwnProfile && (
          <section className="space-y-5">
            <div className="rounded-2xl bg-surface border-[1.5px] border-border p-5 sekai-shadow space-y-4">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h2 className="text-sm font-extrabold uppercase tracking-wider text-accent flex items-center gap-2">
                  <span>📊</span>
                  <span>Thống kê đọc Story</span>
                </h2>
                <span className="text-xs font-black text-accent">
                  {readingStats.overallPercent}% hoàn thành
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="p-3 rounded-xl bg-surface-alt border border-border">
                  <div className="text-lg sm:text-xl font-black text-accent">
                    {readingStats.watchedChapters}
                  </div>
                  <div className="text-[11px] font-bold text-muted">
                    / {readingStats.totalChapters} tập đã xem
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-surface-alt border border-border">
                  <div className="text-lg sm:text-xl font-black text-emerald-500">
                    {readingStats.completedEvents}
                  </div>
                  <div className="text-[11px] font-bold text-muted">
                    / {readingStats.totalEvents} bộ xong 100%
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-surface-alt border border-border">
                  <div className="text-lg sm:text-xl font-black">
                    {readingStats.activeStories.length}
                  </div>
                  <div className="text-[11px] font-bold text-muted">
                    Bộ đã từng mở
                  </div>
                </div>
              </div>

              <div className="space-y-2.5 pt-1">
                {["ln", "mmj", "vbs", "wxs", "n25", "vs"].map((unitKey) => {
                  const uInfo = UNITS[unitKey];
                  const stat = readingStats.byUnit[unitKey] || {
                    watched: 0,
                    total: 0,
                  };
                  const pct =
                    stat.total > 0
                      ? Math.round((stat.watched / stat.total) * 100)
                      : 0;

                  return (
                    <div key={unitKey} className="space-y-1">
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span className="flex items-center gap-1.5">
                          <span
                            className="w-2.5 h-2.5 rounded-full"
                            style={{ backgroundColor: uInfo.color }}
                          />
                          <span>{uInfo.name}</span>
                        </span>
                        <span className="text-muted">
                          {stat.watched}/{stat.total} tập ({pct}%)
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: uInfo.color,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-2xl bg-surface border-[1.5px] border-border p-5 sekai-shadow space-y-3">
              <h3 className="text-sm font-extrabold">
                📖 Story đã xem gần đây
              </h3>
              {readingStats.activeStories.length === 0 ? (
                <p className="text-xs text-muted py-4 text-center">
                  Bạn chưa xem tập nào. Hãy quay lại trang chủ chọn một Story
                  nhé!
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {readingStats.activeStories.map(
                    ({ ev, watchedCount, totalCount, percent }) => (
                      <button
                        key={ev.id}
                        type="button"
                        onClick={() => navigate(`/event/${ev.id}`)}
                        className="flex items-center gap-3 p-2.5 rounded-xl bg-surface-alt border border-border hover:border-accent transition text-left"
                      >
                        {ev.banner && (
                          <img
                            src={resolveImageUrl(ev.banner)}
                            alt={ev.title}
                            className="w-16 h-8 rounded object-cover shrink-0"
                          />
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-extrabold truncate">
                            {ev.title}
                          </div>
                          <div className="text-[11px] font-bold text-accent">
                            {watchedCount}/{totalCount} tập ({percent}%)
                          </div>
                        </div>
                      </button>
                    )
                  )}
                </div>
              )}
            </div>
          </section>
        )}
      </div>

      {/* MỤC BẠN BÈ & KẾT BẠN (chỉ hiện ở trang cá nhân của mình) */}
      {isOwnProfile && <FriendsSection />}

      {/* MODAL CHỌN AVATAR */}
      {isOwnProfile && avatarModalOpen && (
        <div
          onClick={() => setAvatarModalOpen(false)}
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
                onClick={() => setAvatarModalOpen(false)}
                className="w-7 h-7 rounded-full hover:bg-border/60 font-bold text-muted"
              >
                ✕
              </button>
            </div>

            <div className="p-4 space-y-4 max-h-[75vh] overflow-y-auto unit-scrollbar">
              <div className="flex flex-wrap items-center gap-2.5">
                <label
                  className={`px-4 py-2 rounded-full text-xs font-extrabold bg-accent text-white cursor-pointer hover:brightness-105 transition ${
                    uploadingAvatar ? "opacity-60 pointer-events-none" : ""
                  }`}
                >
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    disabled={uploadingAvatar}
                    onChange={handleUploadCustomAvatar}
                  />
                  {uploadingAvatar
                    ? "Đang tải ảnh lên..."
                    : "Tải ảnh từ máy tính"}
                </label>

                {currentUser.googleAvatarUrl && (
                  <button
                    type="button"
                    onClick={() =>
                      handleSelectAvatarUrl(currentUser.googleAvatarUrl)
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
                        onClick={() => handleSelectAvatarUrl(ch.avatar)}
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
      )}

      {/* MODAL CHỌN ẢNH BÌA */}
      {isOwnProfile && coverModalOpen && (
        <div
          onClick={() => setCoverModalOpen(false)}
          className="fixed inset-0 z-[100] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl bg-surface border-[1.5px] border-border rounded-2xl shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-border bg-surface-alt flex items-center justify-between">
              <h3 className="font-extrabold text-sm">
                🎨 Chọn Nhân Vật Ảnh Bìa (Màu trang đổi theo nhân vật)
              </h3>
              <button
                type="button"
                onClick={() => setCoverModalOpen(false)}
                className="w-7 h-7 rounded-full hover:bg-border/60 font-bold text-muted"
              >
                ✕
              </button>
            </div>

            <div className="p-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 max-h-[75vh] overflow-y-auto unit-scrollbar">
              {characters.map((ch) => {
                const isPicked = coverChar?.id === ch.id;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => handleSelectCoverChar(ch.id)}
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
      )}
    </div>
  );
}