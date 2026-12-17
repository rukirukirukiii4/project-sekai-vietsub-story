import { Link } from "react-router-dom";
import siteConfig from "../../data/siteConfig.json";
import { useData } from "../../contexts/DataContext";

const UNIT_BAR_COLORS = [
  "#4455dd", // Leo/need
  "#68c72e", // MORE MORE JUMP!
  "#ee1166", // Vivid BAD SQUAD
  "#ff9900", // Wonderlands×Showtime
  "#884499", // 25-ji, Nightcord de.
  "#33ccbb", // Virtual Singer
];

export default function Footer() {
  const { events, characters } = useData();
  const currentYear = new Date().getFullYear();

  const totalChapters = events.reduce(
    (sum, ev) => sum + (ev.chapters?.length || 0),
    0
  );

  return (
    <footer className="mt-auto bg-surface border-t-[3px] border-accent transition-colors duration-200">
      <div className="max-w-[1240px] mx-auto px-4 sm:px-5 py-7 sm:py-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8 items-start">
          {/* Cột 1: Thông tin thương hiệu & Disclaimer */}
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <div
                className="w-7 h-7 rounded-[8px] rotate-45 grid place-items-center shrink-0 shadow-sm"
                style={{
                  background: "linear-gradient(135deg, var(--accent), #38bdf8)",
                }}
              >
                <span className="-rotate-45 text-white font-extrabold text-xs">
                  ★
                </span>
              </div>
              <span className="text-lg font-extrabold tracking-wide">
                {siteConfig.siteTitle}
              </span>
            </div>

            <p className="text-xs text-muted leading-relaxed">
              {siteConfig.subtitle}. Dự án phi lợi nhuận thực hiện bởi Project
              Sekai Vietsub dành cho cộng đồng Project Sekai Việt Nam.
            </p>

            <p className="text-[11px] text-muted/80 leading-relaxed">
              Mọi bản quyền nhân vật, hình ảnh và cốt truyện gốc thuộc về{" "}
              <strong className="font-semibold text-muted">
                SEGA / Colorful Palette / Crypton Future Media
              </strong>
              .
            </p>
          </div>

          {/* Cột 2 & Cột 3: xếp 2 cột song song trên điện thoại, tách thành cột 2 & 3 trên desktop */}
          <div className="grid grid-cols-2 gap-6 md:contents">
            {/* Cột 2: Điều hướng nhanh & Thống kê */}
            <div className="space-y-3">
              <h3 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-accent">
                Khám phá
              </h3>

              <ul className="flex flex-col gap-2 text-xs font-semibold text-muted">
                <li>
                  <Link to="/" className="hover:text-accent transition">
                    Event & Main Story
                  </Link>
                </li>
                <li>
                  <Link
                    to="/side-stories"
                    className="hover:text-accent transition"
                  >
                    Side Story & Nhân vật
                  </Link>
                </li>
                <li>
                  <Link to="/profile" className="hover:text-accent transition">
                    Trang cá nhân
                  </Link>
                </li>
              </ul>

              <div className="hidden md:block pt-1 space-y-2 max-w-[280px]">
                <div className="flex gap-1 h-1 rounded-full overflow-hidden">
                  {UNIT_BAR_COLORS.map((color) => (
                    <span
                      key={color}
                      className="flex-1 rounded-full opacity-85"
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
                <p className="text-[11px] font-semibold text-muted">
                  {events.length} bộ Story • {totalChapters} tập Vietsub •{" "}
                  {characters.length} nhân vật
                </p>
              </div>
            </div>

            {/* Cột 3: Kết nối & Kênh Vietsub */}
            <div className="space-y-3">
              <h3 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-accent">
                Theo dõi
              </h3>
              <p className="hidden md:block text-xs text-muted leading-relaxed">
                Đừng quên đăng ký kênh để nhận thông báo sớm nhất khi có tập
                Vietsub mới nhé!
              </p>

              {/* Mobile: icon YouTube & Facebook gọn như phác thảo */}
              <div className="flex md:hidden items-center gap-3 pt-0.5">
                <a
                  href={siteConfig.channelUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="YouTube"
                  className="w-9 h-9 rounded-xl border-[1.5px] border-rose-500/80 text-rose-600 dark:text-rose-400 flex items-center justify-center hover:bg-rose-500 hover:text-white transition"
                >
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M21.8 8s-.2-1.4-.8-2c-.8-.8-1.6-.8-2-.9C16.2 5 12 5 12 5s-4.2 0-7 .1c-.4.1-1.2.1-2 .9-.6.6-.8 2-.8 2S2 9.6 2 11.2v1.5c0 1.6.2 3.2.2 3.2s.2 1.4.8 2c.8.8 1.8.8 2.2.9 1.6.1 6.8.2 6.8.2s4.2 0 7-.1c.4-.1 1.2-.1 2-.9.6-.6.8-2 .8-2s.2-1.6.2-3.2v-1.5C22 9.6 21.8 8 21.8 8zM10 14.7V9.3l5.2 2.7-5.2 2.7z" />
                  </svg>
                </a>

                {siteConfig.facebookUrl && (
                  <a
                    href={siteConfig.facebookUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Facebook"
                    className="w-9 h-9 rounded-xl border-[1.5px] border-[#1877f2]/70 text-[#1877f2] dark:text-[#60a5fa] flex items-center justify-center hover:bg-[#1877f2] hover:text-white transition"
                  >
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M13.5 21v-8.2h2.8l.4-3.2h-3.2V7.6c0-.9.3-1.6 1.6-1.6h1.7V3.1c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3v2.3H7.4v3.2h2.7V21h3.4z" />
                    </svg>
                  </a>
                )}
              </div>

              {/* Desktop: nút đầy đủ */}
              <div className="hidden md:flex flex-wrap gap-2.5 pt-1">
                <a
                  href={siteConfig.channelUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold bg-accent text-white hover:brightness-105 transition shadow-sm"
                >
                  {siteConfig.channelName}
                </a>

                {siteConfig.facebookUrl && (
                  <a
                    href={siteConfig.facebookUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold border-[1.5px] border-border bg-surface-alt hover:border-accent hover:text-accent transition"
                  >
                    Facebook ↗
                  </a>
                )}

                {siteConfig.discordUrl && (
                  <a
                    href={siteConfig.discordUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold border-[1.5px] border-border bg-surface-alt hover:border-accent hover:text-accent transition"
                  >
                    Discord ↗
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 pt-4 border-t border-dashed border-border flex flex-col sm:flex-row items-center justify-between gap-2 text-center text-[11px] sm:text-xs text-muted">
          <span>
            © {currentYear} <strong>{siteConfig.siteTitle}</strong>. All rights
            reserved.
          </span>
          <span>Made for Project Sekai VN Community</span>
        </div>
      </div>
    </footer>
  );
}