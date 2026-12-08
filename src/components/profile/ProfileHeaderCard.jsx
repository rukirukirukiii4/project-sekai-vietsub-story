import { UNITS } from "../../constants/units";
import { resolveImageUrl } from "../../utils/helpers";

export default function ProfileHeaderCard({
  currentUser,
  isAdmin,
  coverChar,
  coverColor,
  coverUnit,
  editing,
  onToggleEdit,
  onOpenCoverModal,
  onOpenAvatarModal,
  formValues,
  onFormChange,
  characters,
  saving,
  onSubmitProfile,
}) {
  return (
    <section className="rounded-[20px] overflow-hidden bg-surface border-[1.5px] border-border sekai-shadow mb-5">
      {/* 1. Ảnh bìa chọn nhân vật */}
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

        <button
          type="button"
          onClick={onOpenCoverModal}
          className="absolute top-3.5 right-3.5 z-20 px-3.5 py-1.5 rounded-full text-xs font-extrabold bg-slate-900/70 hover:bg-slate-900 text-white backdrop-blur-sm border border-white/25 transition shadow-md"
        >
          🎨 Đổi ảnh bìa
        </button>
      </div>

      {/* 2. Dải Avatar + Tên + Nút chỉnh sửa */}
      <div className="px-5 pb-5 pt-2 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="flex flex-col sm:flex-row sm:items-end gap-4">
          <div className="relative -mt-14 sm:-mt-16 z-20 shrink-0 self-start">
            <div
              className="w-24 h-24 sm:w-28 sm:h-28 rounded-full p-1 bg-surface shadow-xl"
              style={{ boxShadow: `0 0 0 3px ${coverColor}` }}
            >
              {currentUser.avatarUrl ? (
                <img
                  src={resolveImageUrl(currentUser.avatarUrl)}
                  alt={currentUser.displayName}
                  referrerPolicy="no-referrer"
                  className="w-full h-full rounded-full object-cover"
                />
              ) : (
                <div
                  className="w-full h-full rounded-full flex items-center justify-center text-white font-black text-3xl"
                  style={{ backgroundColor: coverColor }}
                >
                  {currentUser.displayName.charAt(0).toUpperCase()}
                </div>
              )}
            </div>

            <button
                type="button"
                onClick={onOpenAvatarModal}
                className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-slate-900 text-white dark:bg-white dark:text-slate-900 border-2 border-surface shadow-md flex items-center justify-center hover:scale-110 transition"
                title="Đổi ảnh đại diện"
                aria-label="Đổi ảnh đại diện"
                >
                <svg
                    className="w-4 h-4"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    viewBox="0 0 24 24"
                >
                    <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M3 9a2 2 0 012-2h2.2a2 2 0 001.6-.8l.7-.9A2 2 0 0111.1 4.5h1.8a2 2 0 011.6.8l.7.9a2 2 0 001.6.8H19a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"
                    />
                    <circle cx="12" cy="13" r="3.2" />
                </svg>
                </button>
          </div>

          <div className="space-y-1 pb-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-black">
                {currentUser.displayName}
              </h1>
              {isAdmin ? (
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black bg-amber-400 text-slate-900">
                  ★ ADMIN
                </span>
              ) : (
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-surface-alt border border-border text-muted">
                  Thành viên
                </span>
              )}
              {currentUser.titleBadge && (
                <span
                  className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold text-white"
                  style={{ backgroundColor: coverColor }}
                >
                  ✦ {currentUser.titleBadge}
                </span>
              )}
            </div>
            <p className="text-xs text-muted">{currentUser.email}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleEdit}
          className={`self-start sm:self-end px-4 py-2 rounded-full text-xs font-extrabold border-[1.5px] transition ${
            editing
              ? "border-rose-500/40 text-rose-500 bg-rose-500/10"
              : "border-accent text-accent bg-accent-soft hover:bg-accent hover:text-white"
          }`}
        >
          {editing ? "✕ Đóng chỉnh sửa" : "✏️ Chỉnh sửa hồ sơ"}
        </button>
      </div>

      {/* 3. Form chỉnh sửa thông tin */}
      {editing && (
        <form
          onSubmit={onSubmitProfile}
          className="mx-5 mb-5 p-4 rounded-2xl bg-surface-alt border-[1.5px] border-border space-y-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-muted mb-1">
                Tên hiển thị *
              </label>
              <input
                type="text"
                value={formValues.displayName}
                onChange={(e) => onFormChange("displayName", e.target.value)}
                className="w-full px-3 py-2 rounded-xl text-xs border border-border bg-surface outline-none focus:border-accent"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-muted mb-1">
                Danh hiệu / Biệt danh
              </label>
              <input
                type="text"
                value={formValues.titleBadge}
                onChange={(e) => onFormChange("titleBadge", e.target.value)}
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
                value={formValues.favoriteUnit}
                onChange={(e) => onFormChange("favoriteUnit", e.target.value)}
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
                value={formValues.oshiCharId}
                onChange={(e) => onFormChange("oshiCharId", e.target.value)}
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
              value={formValues.bio}
              onChange={(e) => onFormChange("bio", e.target.value)}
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
  );
}