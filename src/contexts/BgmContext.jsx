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

// File WAV im lặng 1 frame để mở khóa Audio ngay trong cú click vào Splash
const SILENT_WAV =
  "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA";

export function BgmProvider({ children }) {
  const location = useLocation();
  const [isBgmEnabled, setIsBgmEnabled] = useLocalStorage(
    "sekai_bgm_enabled_v1",
    true
  );
  const [volume, setVolume] = useLocalStorage("sekai_bgm_volume_v1", 0.45);

  const [hasEntered, setHasEntered] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [needsInteraction, setNeedsInteraction] = useState(false);
  const [currentTrack, setCurrentTrack] = useState(null);

  const audioRef = useRef(null);
  const voiceAudioRef = useRef(null);
  const currentTrackRef = useRef(null);
  const hasEnteredRef = useRef(false);
  const fadeTimerRef = useRef(null);
  const requestIdRef = useRef(0);
  const isFadingRef = useRef(false);

  useEffect(() => {
    currentTrackRef.current = currentTrack;
  }, [currentTrack]);

  useEffect(() => {
    hasEnteredRef.current = hasEntered;
  }, [hasEntered]);

  // Nếu người dùng bắt đầu từ trang khác (như /event/1) và bấm chuột chuyển trang -> coi như đã tương tác
  useEffect(() => {
    if (hasEntered) return;
    if (location.pathname === "/" || location.pathname === "/side-stories") {
      return;
    }

    const markEntered = () => {
      hasEnteredRef.current = true;
      setHasEntered(true);
    };

    window.addEventListener("click", markEntered, { once: true });
    return () => window.removeEventListener("click", markEntered);
  }, [hasEntered, location.pathname]);

  // Khởi tạo Audio cho BGM và Voice nhân vật
  useEffect(() => {
    const audio = new Audio();
    audio.loop = true;
    audio.preload = "auto";
    audioRef.current = audio;

    const voiceAudio = new Audio();
    voiceAudio.loop = false;
    voiceAudio.volume = 0.85;
    voiceAudioRef.current = voiceAudio;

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
      voiceAudio.pause();
      voiceAudio.src = "";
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

  // Tắt BGM mượt mà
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

  // Phát BGM Event từ đầu + Fade-in / Fade-out
  const playEventBgm = useCallback(
    (url, title = "", eventId = "") => {
      const resolved = resolveAudioUrl(url);
      requestIdRef.current += 1;
      const myId = requestIdRef.current;

      if (!resolved) {
        setCurrentTrack(null);
        currentTrackRef.current = null;
        stopBgm();
        return;
      }

      const nextTrack = { url: resolved, title, eventId };
      setCurrentTrack(nextTrack);
      currentTrackRef.current = nextTrack;

      // Chờ người dùng bấm qua màn hình chào mới phát tiếng
      if (!hasEnteredRef.current || !isBgmEnabled) {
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
              setNeedsInteraction(true);
              setIsPlaying(false);
            });
        }
      };

      if (!audio.paused && audio.volume > 0.02) {
        animateVolume(audio.volume, 0, 220, startNewTrack);
      } else {
        startNewTrack();
      }
    },
    [isBgmEnabled, volume, animateVolume, stopBgm]
  );

  // Hàm được gọi khi người dùng chạm vào WelcomeSplash
  const enterSite = useCallback(
    ({ enableBgm = true } = {}) => {
      hasEnteredRef.current = true;
      setHasEntered(true);
      setNeedsInteraction(false);

      if (!enableBgm) {
        setIsBgmEnabled(false);
        return;
      }

      // Mở khóa sẵn voiceAudioRef cho trang Side Story
      if (voiceAudioRef.current) {
        voiceAudioRef.current.src = SILENT_WAV;
        voiceAudioRef.current.play().catch(() => {});
      }

      const track = currentTrackRef.current;
      const audio = audioRef.current;

      if (location.pathname === "/" && isBgmEnabled && audio) {
        if (track?.url) {
          requestIdRef.current += 1;
          const myId = requestIdRef.current;
          audio.src = track.url;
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
        } else {
          // Nếu Supabase đang tải dở bài đầu -> mở khóa sẵn Audio bằng file im lặng
          audio.src = SILENT_WAV;
          audio.play().catch(() => {});
        }
      }
    },
    [location.pathname, isBgmEnabled, volume, setIsBgmEnabled, animateVolume]
  );

  // Phát Voice tên nhân vật 1 lần (không loop)
  const playVoice = useCallback((url) => {
    const voiceAudio = voiceAudioRef.current;
    if (!voiceAudio) return;

    voiceAudio.pause();
    voiceAudio.currentTime = 0;

    const resolved = resolveAudioUrl(url);
    if (!resolved) return;

    voiceAudio.src = resolved;
    voiceAudio.loop = false;
    voiceAudio.volume = 0.85;

    const p = voiceAudio.play();
    if (p && typeof p.catch === "function") {
      p.catch(() => {});
    }
  }, []);

  const stopVoice = useCallback(() => {
    const voiceAudio = voiceAudioRef.current;
    if (!voiceAudio) return;
    voiceAudio.pause();
    voiceAudio.currentTime = 0;
  }, []);

  // Tự động tắt BGM khi rời trang chủ, tự tắt Voice khi rời trang Side Story
  useEffect(() => {
    if (location.pathname !== "/") {
      stopBgm();
    }
    if (location.pathname !== "/side-stories") {
      stopVoice();
    }
  }, [location.pathname, stopBgm, stopVoice]);

  const toggleBgm = useCallback(() => {
    if (isBgmEnabled && !needsInteraction) {
      setIsBgmEnabled(false);
      stopBgm();
    } else {
      setIsBgmEnabled(true);
      setNeedsInteraction(false);
      if (currentTrack?.url) {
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
        hasEntered,
        enterSite,
        isBgmEnabled,
        volume,
        isPlaying,
        needsInteraction,
        currentTrack,
        playEventBgm,
        stopBgm,
        toggleBgm,
        changeVolume,
        playVoice,
        stopVoice,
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