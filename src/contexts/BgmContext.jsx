import {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  useCallback,
} from "react";
import { useLocation } from "react-router-dom";
import { useLocalStorage } from "../hooks/useLocalStorage";
import { resolveAudioUrl } from "../utils/helpers";

const BgmContext = createContext(null);

export function BgmProvider({ children }) {
  const location = useLocation();
  const [isBgmEnabled, setIsBgmEnabled] = useLocalStorage(
    "sekai_bgm_enabled_v1",
    true
  );
  const [volume, setVolume] = useLocalStorage("sekai_bgm_volume_v1", 0.45);

  const [isPlaying, setIsPlaying] = useState(false);
  const [needsInteraction, setNeedsInteraction] = useState(false);
  const [currentTrack, setCurrentTrack] = useState(null); // { url, title, eventId }

  const audioRef = useRef(null);
  const fadeTimerRef = useRef(null);
  const requestIdRef = useRef(0);
  const isFadingRef = useRef(false);

  // Khởi tạo duy nhất 1 Audio instance
  useEffect(() => {
    const audio = new Audio();
    audio.loop = true;
    audio.preload = "none";
    audioRef.current = audio;

    const handleEnded = () => setIsPlaying(false);
    const handlePause = () => {
      if (!isFadingRef.current) setIsPlaying(false);
    };
    const handlePlay = () => setIsPlaying(true);

    audio.addEventListener("ended", handleEnded);
    audio.addEventListener("pause", handlePause);
    audio.addEventListener("play", handlePlay);

    return () => {
      if (fadeTimerRef.current) clearInterval(fadeTimerRef.current);
      audio.pause();
      audio.src = "";
      audio.removeEventListener("ended", handleEnded);
      audio.removeEventListener("pause", handlePause);
      audio.removeEventListener("play", handlePlay);
    };
  }, []);

  const clearFade = useCallback(() => {
    if (fadeTimerRef.current) {
      clearInterval(fadeTimerRef.current);
      fadeTimerRef.current = null;
    }
    isFadingRef.current = false;
  }, []);

  const animateVolume = useCallback(
    (fromVol, toVol, durationMs, onDone) => {
      clearFade();
      const audio = audioRef.current;
      if (!audio) return;

      isFadingRef.current = true;
      const steps = Math.max(1, Math.round(durationMs / 25));
      let step = 0;
      audio.volume = Math.max(0, Math.min(1, fromVol));

      fadeTimerRef.current = setInterval(() => {
        step += 1;
        const progress = Math.min(1, step / steps);
        const nextVol = fromVol + (toVol - fromVol) * progress;
        audio.volume = Math.max(0, Math.min(1, nextVol));

        if (progress >= 1) {
          clearFade();
          if (onDone) onDone();
        }
      }, 25);
    },
    [clearFade]
  );

  // Tắt nhạc mượt mà (Fade-out -> Pause -> Reset về 0)
  const stopBgm = useCallback(() => {
    requestIdRef.current += 1;
    const myId = requestIdRef.current;
    const audio = audioRef.current;
    if (!audio) return;

    if (audio.paused) {
      clearFade();
      audio.currentTime = 0;
      setIsPlaying(false);
      return;
    }

    animateVolume(audio.volume, 0, 240, () => {
      if (myId !== requestIdRef.current) return;
      audio.pause();
      audio.currentTime = 0;
      setIsPlaying(false);
    });
  }, [animateVolume, clearFade]);

  // Phát nhạc của Event từ đầu + Fade-in / Fade-out
  const playEventBgm = useCallback(
    (url, title = "", eventId = "") => {
      const resolved = resolveAudioUrl(url);
      requestIdRef.current += 1;
      const myId = requestIdRef.current;

      if (!resolved) {
        setCurrentTrack(null);
        stopBgm();
        return;
      }

      setCurrentTrack({ url: resolved, title, eventId });

      if (!isBgmEnabled) {
        return;
      }

      const audio = audioRef.current;
      if (!audio) return;

      const startNewTrack = () => {
        if (myId !== requestIdRef.current) return;
        audio.src = resolved;
        audio.loop = true;
        audio.currentTime = 0;
        audio.volume = 0;

        const playPromise = audio.play();
        if (playPromise && typeof playPromise.then === "function") {
          playPromise
            .then(() => {
              if (myId !== requestIdRef.current) {
                audio.pause();
                return;
              }
              setNeedsInteraction(false);
              setIsPlaying(true);
              animateVolume(0, volume, 450);
            })
            .catch(() => {
              // Trình duyệt chặn autoplay trước khi người dùng click
              setNeedsInteraction(true);
              setIsPlaying(false);
            });
        }
      };

      // Nếu đang phát bài cũ -> fade-out 220ms rồi mới chuyển bài mới
      // Nếu đang tắt -> phát ngay lập tức trong user click để không bị Safari/Brave chặn
      if (!audio.paused && audio.volume > 0.02) {
        animateVolume(audio.volume, 0, 220, startNewTrack);
      } else {
        startNewTrack();
      }
    },
    [isBgmEnabled, volume, animateVolume, stopBgm]
  );

  // Tự động tắt nhạc ngay khi rời khỏi Trang chủ (vào ReaderPage, SideStory, Admin)
  useEffect(() => {
    if (location.pathname !== "/") {
      stopBgm();
    }
  }, [location.pathname, stopBgm]);

  const toggleBgm = useCallback(() => {
    if (isBgmEnabled && !needsInteraction) {
      setIsBgmEnabled(false);
      stopBgm();
    } else {
      setIsBgmEnabled(true);
      setNeedsInteraction(false);
      if (currentTrack?.url) {
        // Bật lại từ đầu với fade-in
        requestIdRef.current += 1;
        const myId = requestIdRef.current;
        const audio = audioRef.current;
        if (audio) {
          audio.src = currentTrack.url;
          audio.loop = true;
          audio.currentTime = 0;
          audio.volume = 0;
          audio
            .play()
            .then(() => {
              if (myId !== requestIdRef.current) return;
              setIsPlaying(true);
              animateVolume(0, volume, 450);
            })
            .catch(() => setNeedsInteraction(true));
        }
      }
    }
  }, [
    isBgmEnabled,
    needsInteraction,
    currentTrack,
    volume,
    setIsBgmEnabled,
    stopBgm,
    animateVolume,
  ]);

  const changeVolume = useCallback(
    (newVol) => {
      const clamped = Math.max(0, Math.min(1, Number(newVol)));
      setVolume(clamped);
      if (audioRef.current && !isFadingRef.current) {
        audioRef.current.volume = clamped;
      }
    },
    [setVolume]
  );

  return (
    <BgmContext.Provider
      value={{
        isBgmEnabled,
        volume,
        isPlaying,
        needsInteraction,
        currentTrack,
        playEventBgm,
        stopBgm,
        toggleBgm,
        changeVolume,
      }}
    >
      {children}
    </BgmContext.Provider>
  );
}

export function useBgm() {
  const ctx = useContext(BgmContext);
  if (!ctx) throw new Error("useBgm phải được dùng bên trong BgmProvider");
  return ctx;
}