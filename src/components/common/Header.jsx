import { useState } from "react";
import { useNavigate } from "react-router-dom";
import siteConfig from "../../data/siteConfig.json";
import { useAuth } from "../../contexts/AuthContext";
import AuthModal from "./AuthModal";
import NotificationBell from "./NotificationBell";

export default function Header({ isDark, onToggleTheme, onResetUnit }) {
  const navigate = useNavigate();
  const { currentUser, isAdmin } = useAuth();
  const [authOpen, setAuthOpen] = useState(false);

  const handleGoHome = () => {
    if (onResetUnit) onResetUnit();
    navigate("/");
  };

  return (
    <>
      <header className="sticky top-0 z-50 bg-surface border-b-[3px] border-accent shadow-sm transition-colors duration-200">
        <div className="max-w-[1240px] mx-auto px-2.5 sm:px-5 py-2 sm:py-3 flex items-center justify-between gap-2">
          <div
            onClick={handleGoHome}
            className="flex items-center gap-2 sm:gap-3 cursor-pointer select-none min-w-0"
          >
            <div
              className="w-6 h-6 sm:w-9 sm:h-9 rounded-[7px] sm:rounded-[10px] rotate-45 grid place-items-center shrink-0 shadow-md"
              style={{
                background: "linear-gradient(135deg, var(--accent), #38bdf8)",
              }}
            >
              <span className="-rotate-45 text-white font-extrabold text-xs sm:text-base">
                ★
              </span>
            </div>
            <div className="min-w-0">
              <h1 className="text-[13.5px] sm:text-[19px] font-extrabold tracking-wide leading-tight whitespace-nowrap">
                {siteConfig.siteTitle}
              </h1>
              <p className="text-[9.5px] sm:text-xs text-muted truncate max-w-[130px] sm:max-w-none">
                {siteConfig.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 sm:gap-2.5 shrink-0">
            <a
              href={siteConfig.channelUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={siteConfig.channelName}
              title={siteConfig.channelName}
              className="md:hidden w-7 h-7 rounded-lg border-[1.5px] border-rose-500/80 text-rose-600 dark:text-rose-400 flex items-center justify-center hover:bg-rose-500 hover:text-white transition"
            >
              <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M21.8 8s-.2-1.4-.8-2c-.8-.8-1.6-.8-2-.9C16.2 5 12 5 12 5s-4.2 0-7 .1c-.4.1-1.2.1-2 .9-.6.6-.8 2-.8 2S2 9.6 2 11.2v1.5c0 1.6.2 3.2.2 3.2s.2 1.4.8 2c.8.8 1.8.8 2.2.9 1.6.1 6.8.2 6.8.2s4.2 0 7-.1c.4-.1 1.2-.1 2-.9.6-.6.8-2 .8-2s.2-1.6.2-3.2v-1.5C22 9.6 21.8 8 21.8 8zM10 14.7V9.3l5.2 2.7-5.2 2.7z" />
              </svg>
            </a>

            <a
              href={siteConfig.channelUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-[13px] font-semibold bg-accent text-white hover:brightness-105 transition"
            >
              {siteConfig.channelName}
            </a>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? "Giao diện sáng" : "Giao diện tối"}
              title={isDark ? "Giao diện sáng" : "Giao diện tối"}
              className="w-7 h-7 md:w-auto md:h-auto md:px-3.5 md:py-2 rounded-full text-[13px] font-semibold border-[1.5px] border-border bg-surface-alt hover:border-accent hover:text-accent transition inline-flex items-center justify-center gap-1.5"
            >
              {isDark ? (
                <svg
                  className="w-3.5 h-3.5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  viewBox="0 0 24 24"
                >
                  <circle cx="12" cy="12" r="4" />
                  <path
                    strokeLinecap="round"
                    d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32l1.41-1.41"
                  />
                </svg>
              ) : (
                <svg
                  className="w-3.5 h-3.5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"
                  />
                </svg>
              )}
              <span className="hidden md:inline">
                {isDark ? "Giao diện sáng" : "Giao diện tối"}
              </span>
            </button>

            {currentUser && <NotificationBell />}

            <button
              type="button"
              onClick={() => setAuthOpen(true)}
              aria-label={currentUser ? currentUser.displayName : "Đăng nhập"}
              className={`inline-flex items-center gap-1.5 sm:gap-2 rounded-full text-xs sm:text-[13px] font-bold transition ${
                currentUser
                  ? "p-0.5 sm:px-3.5 sm:py-2 border-[1.5px] border-border bg-surface-alt hover:border-accent hover:text-accent"
                  : "px-2.5 sm:px-3.5 py-1.5 sm:py-2 bg-accent text-white hover:brightness-105"
              }`}
            >
              {currentUser ? (
                <>
                  {currentUser.avatarUrl ? (
                    <img
                      src={currentUser.avatarUrl}
                      alt={currentUser.displayName}
                      referrerPolicy="no-referrer"
                      className="w-6 h-6 sm:w-5 sm:h-5 rounded-full object-cover"
                    />
                  ) : (
                    <span className="w-6 h-6 sm:w-5 sm:h-5 rounded-full bg-accent text-white text-[11px] flex items-center justify-center">
                      {currentUser.displayName.charAt(0).toUpperCase()}
                    </span>
                  )}
                  <span className="hidden sm:inline max-w-[120px] truncate">
                    {currentUser.displayName}
                  </span>
                  {isAdmin && (
                    <span className="hidden sm:inline-block px-1.5 py-0.5 rounded-full text-[10px] font-black bg-amber-400 text-slate-900">
                      ADMIN
                    </span>
                  )}
                </>
              ) : (
                <span>Đăng nhập</span>
              )}
            </button>

            {isAdmin && (
              <button
                type="button"
                onClick={() => navigate("/admin")}
                className="inline-flex items-center gap-1.5 px-2 sm:px-3.5 py-1 sm:py-2 rounded-full text-[10.5px] sm:text-[13px] font-bold border-[1.5px] border-amber-400/70 bg-amber-400/15 text-amber-600 dark:text-amber-300 hover:bg-amber-400 hover:text-slate-900 transition"
              >
                <span className="sm:hidden">Data</span>
                <span className="hidden sm:inline">Kho data</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <AuthModal isOpen={authOpen} onClose={() => setAuthOpen(false)} />
    </>
  );
}