import { resolveImageUrl } from "../../utils/helpers";

export default function ProfileInfoPanel({
  currentUser,
  coverChar,
  coverColor,
  oshiChar,
  favUnitMeta,
}) {
  const joinDateText = currentUser.createdAt
    ? new Date(currentUser.createdAt).toLocaleDateString("vi-VN")
    : "—";

  return (
    <section className="rounded-2xl bg-surface border-[1.5px] border-border p-5 sekai-shadow space-y-4">
      <h2 className="text-sm font-extrabold uppercase tracking-wider text-accent flex items-center gap-2">
        <span>🪪</span>
        <span>Thông tin cá nhân</span>
      </h2>

      <div className="p-3.5 rounded-xl bg-surface-alt border border-border text-xs sm:text-[13px] leading-relaxed">
        {currentUser.bio ? (
          currentUser.bio
        ) : (
          <span className="text-muted italic">
            Chưa có lời giới thiệu. Bấm &ldquo;Chỉnh sửa hồ sơ&rdquo; để viết
            vài dòng về bạn nhé!
          </span>
        )}
      </div>

      <div className="space-y-2.5 text-xs">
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
  );
}