import { useState, useEffect, useCallback, useRef } from "react";
import { useLocation } from "react-router-dom";
import siteConfig from "../../data/siteConfig.json";
import { UNITS } from "../../constants/units";
import { resolveImageUrl, resolveAudioUrl } from "../../utils/helpers";
import { useBgm } from "../../contexts/BgmContext";
import { useData } from "../../contexts/DataContext";

const ESSENTIAL_CONCURRENCY = 6;
const BACKGROUND_CONCURRENCY = 3;
const PER_IMAGE_TIMEOUT_MS = 3000;
const MAX_SPLASH_WAIT_MS = 5000; // Giới hạn tối đa đúng 5 giây

function preloadSingleImage(url) {
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = "async";

    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve();
    };

    const timer = setTimeout(finish, PER_IMAGE_TIMEOUT_MS);
    img.onload = finish;
    img.onerror = finish;
    img.src = url;
  });
}

// Tải ngầm các ảnh còn lại sau khi người dùng đã vào web (không đụng React state)
function preloadUrlsInBackground(urls = []) {
  if (!urls.length) return;
  let cursor = 0;

  const worker = async () => {
    while (cursor < urls.length) {
      const idx = cursor++;
      await preloadSingleImage(urls[idx]);
    }
  };

  const count = Math.min(BACKGROUND_CONCURRENCY, urls.length);
  for (let i = 0; i < count; i++) {
    worker();
  }
}

export default function WelcomeSplash() {
  const location = useLocation();
  const { hasEntered, enterSite } = useBgm();
  const { events, characters, dataLoading } = useData();

  const [closing, setClosing] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [progress, setProgress] = useState(10);
  const [statusText, setStatusText] = useState("Đang kết nối dữ liệu...");

  const startedPreloadRef = useRef(false);
  const readyRef = useRef(false);

  const shouldShow =
    !hasEntered &&
    (location.pathname === "/" || location.pathname === "/side-stories");

  // Trần tối đa 5 giây tính từ lúc mở màn hình chào -> luôn mở khóa cho vào web
  useEffect(() => {
    if (!shouldShow || isReady) return;

    const hardCapTimer = setTimeout(() => {
      readyRef.current = true;
      setProgress(100);
      setStatusText("Đã sẵn sàng!");
      setIsReady(true);
    }, MAX_SPLASH_WAIT_MS);

    return () => clearTimeout(hardCapTimer);
  }, [shouldShow, isReady]);

  // Lớp 1: Chỉ tải ảnh thiết yếu đầu trang -> xong là mở khóa; phần còn lại tải ngầm
  useEffect(() => {
    if (!shouldShow || isReady) return;
    if (dataLoading) {
      setProgress(12);
      setStatusText("Đang tải dữ liệu Story...");
      return;
    }
    if (startedPreloadRef.current) return;
    startedPreloadRef.current = true;

    let cancelled = false;

    const runPreload = async () => {
      const essentialSet = new Set();
      const backgroundSet = new Set();

      // Logo các nhóm nhạc
      Object.values(UNITS).forEach((u) => {
        if (u?.logo) essentialSet.add(resolveImageUrl(u.logo));
      });

      if (location.pathname === "/") {
        // Chỉ chặn chờ 3 Event đầu tiên cho cực nhanh
        events.slice(0, 3).forEach((ev) => {
          if (ev.bgImage) essentialSet.add(resolveImageUrl(ev.bgImage));
          if (ev.logo) essentialSet.add(resolveImageUrl(ev.logo));
          if (ev.banner) essentialSet.add(resolveImageUrl(ev.banner));
        });

        // Các Event từ #4 trở đi đưa vào hàng đợi tải ngầm sau
        events.slice(3).forEach((ev) => {
          if (ev.bgImage) backgroundSet.add(resolveImageUrl(ev.bgImage));
          if (ev.logo) backgroundSet.add(resolveImageUrl(ev.logo));
          if (ev.banner) backgroundSet.add(resolveImageUrl(ev.banner));
        });

        // Làm ấm cache cho BGM đầu tiên
        const firstBgm = events[0]?.bgm;
        if (firstBgm) {
          const warmupAudio = new Audio();
          warmupAudio.preload = "auto";
          warmupAudio.src = resolveAudioUrl(firstBgm);
        }
      } else if (location.pathname === "/side-stories") {
        // Chỉ chặn chờ 5 nhân vật đầu tiên
        characters.slice(0, 5).forEach((ch) => {
          if (ch.avatar) essentialSet.add(resolveImageUrl(ch.avatar));
          if (ch.portrait) essentialSet.add(resolveImageUrl(ch.portrait));
        });

        characters.slice(5).forEach((ch) => {
          if (ch.avatar) backgroundSet.add(resolveImageUrl(ch.avatar));
          if (ch.portrait) backgroundSet.add(resolveImageUrl(ch.portrait));
        });
      }

      const essentialUrls = Array.from(essentialSet).filter(Boolean);
      const remainingUrls = Array.from(backgroundSet).filter(
        (u) => u && !essentialSet.has(u)
      );

      const total = essentialUrls.length;
      if (total === 0) {
        if (!cancelled && !readyRef.current) {
          readyRef.current = true;
          setProgress(100);
          setStatusText("Đã sẵn sàng!");
          setIsReady(true);
        }
        preloadUrlsInBackground(remainingUrls);
        return;
      }

      setProgress(20);
      setStatusText(`Đang tải tài nguyên (0/${total})...`);

      let completed = 0;
      let cursor = 0;

      const worker = async () => {
        while (cursor < total && !cancelled && !readyRef.current) {
          const idx = cursor++;
          await preloadSingleImage(essentialUrls[idx]);
          if (cancelled || readyRef.current) return;

          completed += 1;
          const pct = Math.min(99, 20 + Math.round((completed / total) * 80));
          setProgress(pct);
          setStatusText(`Đang tải tài nguyên (${completed}/${total})...`);
        }
      };

      const workerCount = Math.min(ESSENTIAL_CONCURRENCY, total);
      await Promise.all(Array.from({ length: workerCount }, () => worker()));

      if (!cancelled && !readyRef.current) {
        readyRef.current = true;
        setProgress(100);
        setStatusText("Đã sẵn sàng!");
        setIsReady(true);
      }

      // Bắt đầu tải ngầm các ảnh còn lại trong nền
      preloadUrlsInBackground(remainingUrls);
    };

    runPreload();

    return () => {
      cancelled = true;
    };
  }, [shouldShow, isReady, dataLoading, location.pathname, events, characters]);

  const handleEnter = useCallback(() => {
    if (!isReady || closing) return;
    setClosing(true);
    enterSite({ enableBgm: true });
  }, [isReady, closing, enterSite]);

  useEffect(() => {
    if (!shouldShow || !isReady) return;

    const handleKeyDown = (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        handleEnter();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [shouldShow, isReady, handleEnter]);

  if (!shouldShow && !closing) return null;
  if (hasEntered && !closing) return null;

  return (
    <div
      onClick={handleEnter}
      className={`fixed inset-0 z-[200] flex items-center justify-center p-5 select-none caret-transparent transition-all duration-500 ${
        isReady ? "cursor-pointer" : "cursor-wait"
      } ${
        closing
          ? "opacity-0 scale-105 pointer-events-none"
          : "opacity-100 scale-100"
      }`}
      style={{
        background:
          "radial-gradient(circle at 50% 35%, rgba(0, 204, 187, 0.22), rgba(15, 23, 42, 0.9) 70%)",
        backdropFilter: "blur(14px)",
        WebkitBackdropFilter: "blur(14px)",
      }}
    >
      <div className="relative max-w-md w-full text-center flex flex-col items-center gap-5 px-6 py-10 rounded-3xl border border-white/15 bg-slate-900/65 shadow-2xl">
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

        {!isReady ? (
          <div className="w-full max-w-xs space-y-2 mt-1">
            <div className="flex items-center justify-between text-[11px] font-bold text-slate-300">
              <span>{statusText}</span>
              <span className="text-teal-300 tabular-nums">{progress}%</span>
            </div>
            <div className="w-full h-2 rounded-full bg-white/15 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#6ef2e2] to-[#38bdf8] transition-all duration-200"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        ) : (
          <div className="mt-2 px-6 py-3 rounded-full bg-gradient-to-r from-[#6ef2e2] to-[#5ce6d6] text-[#0f3d3e] font-black text-xs sm:text-sm tracking-wide shadow-[0_6px_24px_rgba(92,230,214,0.45)] animate-pulse">
            Chạm bất kỳ đâu để vào SEKAI
          </div>
        )}
      </div>
    </div>
  );
}