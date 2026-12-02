import { useState, useEffect, useCallback } from "react";
import { useLocation } from "react-router-dom";
import siteConfig from "../../data/siteConfig.json";
import { useBgm } from "../../contexts/BgmContext";

export default function WelcomeSplash() {
  const location = useLocation();
  const { hasEntered, enterSite } = useBgm();
  const [closing, setClosing] = useState(false);

  const shouldShow =
    !hasEntered &&
    (location.pathname === "/" || location.pathname === "/side-stories");

  const handleEnter = useCallback(() => {
    if (closing) return;
    setClosing(true);
    enterSite({ enableBgm: true });
  }, [closing, enterSite]);

  useEffect(() => {
    if (!shouldShow) return;

    const handleKeyDown = (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        handleEnter();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [shouldShow, handleEnter]);

  if (!shouldShow && !closing) return null;
  if (hasEntered && !closing) return null;

  return (
    <div
      onClick={handleEnter}
      className={`fixed inset-0 z-[200] flex items-center justify-center p-5 cursor-pointer select-none transition-all duration-500 ${
        closing
          ? "opacity-0 scale-105 pointer-events-none"
          : "opacity-100 scale-100"
      }`}
      style={{
        background:
          "radial-gradient(circle at 50% 35%, rgba(0, 204, 187, 0.22), rgba(15, 23, 42, 0.88) 70%)",
        backdropFilter: "blur(14px)",
        WebkitBackdropFilter: "blur(14px)",
      }}
    >
      <div className="relative max-w-md w-full text-center flex flex-col items-center gap-5 px-6 py-10 rounded-3xl border border-white/15 bg-slate-900/60 shadow-2xl">
        {/* Logo hình thoi phát sáng */}
        <div className="relative">
          <div className="absolute -inset-3 rounded-2xl bg-accent/30 blur-xl animate-pulse" />
          <div
            className="relative w-16 h-16 rounded-2xl rotate-45 grid place-items-center shadow-lg border border-white/30"
            style={{
              background: "linear-gradient(135deg, #00ccbb, #38bdf8)",
            }}
          >
            <span className="-rotate-45 text-white font-black text-3xl">★</span>
          </div>
        </div>

        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-3xl font-black tracking-[0.16em] text-white">
            {siteConfig.siteTitle}
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 font-medium">
            {siteConfig.subtitle}
          </p>
        </div>

        <div className="mt-2 px-6 py-3 rounded-full bg-gradient-to-r from-[#6ef2e2] to-[#5ce6d6] text-[#0f3d3e] font-black text-xs sm:text-sm tracking-wide shadow-[0_6px_24px_rgba(92,230,214,0.45)] animate-pulse">
          ♪ Chạm bất kỳ đâu để vào SEKAI
        </div>
      </div>
    </div>
  );
}