import { useEffect, useRef } from "react";
import { extractYouTubeId } from "../../utils/helpers";
import { useLocalStorage } from "../../hooks/useLocalStorage";

let ytApiPromise = null;

function loadYouTubeIframeApi() {
  if (window.YT?.Player) {
    return Promise.resolve(window.YT);
  }
  if (ytApiPromise) {
    return ytApiPromise;
  }

  ytApiPromise = new Promise((resolve) => {
    const existingScript = document.querySelector(
      'script[src="https://www.youtube.com/iframe_api"]'
    );
    const prevReady = window.onYouTubeIframeAPIReady;

    window.onYouTubeIframeAPIReady = () => {
      if (typeof prevReady === "function") prevReady();
      resolve(window.YT);
    };

    if (!existingScript) {
      const tag = document.createElement("script");
      tag.src = "https://www.youtube.com/iframe_api";
      tag.async = true;
      document.head.appendChild(tag);
    }
  });

  return ytApiPromise;
}

export default function VideoPlayer({
  playing,
  hasPrev,
  hasNext,
  canAutoNext = false,
  onPrev,
  onNext,
  onAutoNext,
  onProgressUpdate,
}) {
  const videoId = playing ? extractYouTubeId(playing.youtube) : null;
  const [autoNext, setAutoNext] = useLocalStorage(
    "sekai_autoplay_next_v1",
    true
  );

  const playerHostRef = useRef(null);
  const playerRef = useRef(null);
  const playerReadyRef = useRef(false);
  const pollTimerRef = useRef(null);

  const activeMetaRef = useRef(null);
  const pendingLoadRef = useRef(null);
  const userStartedThisKeyRef = useRef(false);
  const hasEndedRef = useRef(false);

  const autoNextRef = useRef(autoNext);
  const canAutoNextRef = useRef(canAutoNext);
  const onProgressUpdateRef = useRef(onProgressUpdate);
  const onAutoNextRef = useRef(onAutoNext);

  useEffect(() => {
    autoNextRef.current = autoNext;
  }, [autoNext]);

  useEffect(() => {
    canAutoNextRef.current = canAutoNext;
  }, [canAutoNext]);

  useEffect(() => {
    onProgressUpdateRef.current = onProgressUpdate;
  }, [onProgressUpdate]);

  useEffect(() => {
    onAutoNextRef.current = onAutoNext;
  }, [onAutoNext]);

  const stopPolling = () => {
    if (pollTimerRef.current) {
      clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  };

  const flushProgress = ({ ended = false, forceSync = false } = {}) => {
    const meta = activeMetaRef.current;
    const player = playerRef.current;
    if (!meta || meta.type !== "chapter" || !player || !playerReadyRef.current) {
      return;
    }

    try {
      const duration = Number(player.getDuration?.() || 0);
      const rawCurrent = Number(player.getCurrentTime?.() || 0);
      const currentTime = ended && duration > 0 ? duration : rawCurrent;

      if (duration <= 0 && !ended) return;

      onProgressUpdateRef.current?.({
        epIndex: meta.epIndex,
        currentTime,
        duration,
        ended,
        forceSync,
      });
    } catch {
      // Bỏ qua nếu player đang được dọn dẹp
    }
  };

  const startPolling = () => {
    stopPolling();
    pollTimerRef.current = setInterval(() => {
      flushProgress({ ended: false, forceSync: false });
    }, 1000);
  };

  const destroyPlayer = () => {
    stopPolling();
    flushProgress({ forceSync: true });
    playerReadyRef.current = false;
    activeMetaRef.current = null;
    pendingLoadRef.current = null;

    if (playerRef.current) {
      try {
        playerRef.current.destroy();
      } catch {
        // Bỏ qua lỗi khi dọn dẹp iframe
      }
      playerRef.current = null;
    }

    if (playerHostRef.current) {
      playerHostRef.current.innerHTML = "";
    }
  };

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        flushProgress({ forceSync: true });
      }
    };
    const handlePageHide = () => {
      flushProgress({ forceSync: true });
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("pagehide", handlePageHide);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("pagehide", handlePageHide);
      destroyPlayer();
    };
  }, []);

  useEffect(() => {
    hasEndedRef.current = false;

    if (!videoId) {
      destroyPlayer();
      return;
    }

    const wantAutoPlay = Boolean(playing?.autoPlay);
    const startSeconds = Math.max(0, Math.floor(Number(playing?.startSeconds) || 0));
    const playKey = playing?.key || videoId;

    const nextMeta = {
      key: playKey,
      type: playing?.type || "chapter",
      epIndex: playing?.epIndex ?? null,
      videoId,
      autoPlay: wantAutoPlay,
      startSeconds,
    };

    pendingLoadRef.current = nextMeta;

    if (playerRef.current) {
      if (!playerReadyRef.current) return;

      const isSameKey = activeMetaRef.current?.key === playKey;

      if (isSameKey) {
        if (
          !userStartedThisKeyRef.current &&
          startSeconds > 0 &&
          activeMetaRef.current?.startSeconds !== startSeconds
        ) {
          activeMetaRef.current = nextMeta;
          playerRef.current.cueVideoById({ videoId, startSeconds });
        }
        return;
      }

      stopPolling();
      flushProgress({ forceSync: true });

      userStartedThisKeyRef.current = false;
      activeMetaRef.current = nextMeta;

      if (wantAutoPlay) {
        playerRef.current.loadVideoById({ videoId, startSeconds });
      } else {
        playerRef.current.cueVideoById({ videoId, startSeconds });
      }
      return;
    }

    let cancelled = false;

    loadYouTubeIframeApi().then((YT) => {
      if (cancelled || !playerHostRef.current || playerRef.current) return;

      const mountNode = document.createElement("div");
      mountNode.style.width = "100%";
      mountNode.style.height = "100%";
      playerHostRef.current.innerHTML = "";
      playerHostRef.current.appendChild(mountNode);

      const initial = pendingLoadRef.current || nextMeta;
      userStartedThisKeyRef.current = false;
      activeMetaRef.current = initial;

      playerRef.current = new YT.Player(mountNode, {
        width: "100%",
        height: "100%",
        videoId: initial.videoId,
        playerVars: {
          rel: 0,
          autoplay: initial.autoPlay ? 1 : 0,
          start: initial.startSeconds > 0 ? initial.startSeconds : 0,
          origin: window.location.origin,
        },
        events: {
          onReady: (event) => {
            if (cancelled) return;
            playerReadyRef.current = true;

            const iframeEl = event.target.getIframe?.();
            if (iframeEl) {
              iframeEl.style.width = "100%";
              iframeEl.style.height = "100%";
              iframeEl.style.display = "block";
              iframeEl.style.border = "0";
            }

            const latest = pendingLoadRef.current;
            if (
              latest &&
              (latest.key !== initial.key ||
                latest.startSeconds !== initial.startSeconds)
            ) {
              activeMetaRef.current = latest;
              if (latest.autoPlay) {
                event.target.loadVideoById({
                  videoId: latest.videoId,
                  startSeconds: latest.startSeconds,
                });
              } else {
                event.target.cueVideoById({
                  videoId: latest.videoId,
                  startSeconds: latest.startSeconds,
                });
              }
            }
          },
          onStateChange: (event) => {
            if (event.data === YT.PlayerState.PLAYING) {
              userStartedThisKeyRef.current = true;
              hasEndedRef.current = false;
              flushProgress({ ended: false, forceSync: false });
              startPolling();
            } else if (event.data === YT.PlayerState.PAUSED) {
              stopPolling();
              flushProgress({ ended: false, forceSync: true });
            } else if (
              event.data === YT.PlayerState.ENDED &&
              !hasEndedRef.current
            ) {
              hasEndedRef.current = true;
              stopPolling();
              flushProgress({ ended: true, forceSync: true });
              if (autoNextRef.current && canAutoNextRef.current) {
                onAutoNextRef.current?.();
              }
            }
          },
        },
      });
    });

    return () => {
      cancelled = true;
    };
  }, [videoId, playing?.key, playing?.autoPlay, playing?.startSeconds]);

  const creditItems = playing?.credits
    ? [
        { label: "Trans", value: playing.credits.trans },
        { label: "PR", value: playing.credits.pr },
        { label: "Edit", value: playing.credits.edit },
        { label: "Encode", value: playing.credits.encode },
        { label: "QC", value: playing.credits.qc },
      ].filter((c) => c.value && String(c.value).trim())
    : [];

  return (
    <section className="bg-surface border-[1.5px] border-border rounded-[14px] sekai-shadow overflow-hidden">
      <div className="relative w-full aspect-video bg-slate-900 overflow-hidden">
        <div
          ref={playerHostRef}
          className={videoId ? "sekai-yt-host" : "hidden"}
        />

        {!videoId && (
          <div className="absolute inset-0 flex items-center justify-center text-center text-slate-300 p-6">
            <strong className="block text-base text-white">
              Video đang được cập nhật
            </strong>
          </div>
        )}
      </div>

      {playing && (
        <>
          <div className="p-3.5 sm:p-4 border-t-[1.5px] border-border flex items-center justify-between gap-2.5 sm:gap-3 flex-wrap">
            <div className="flex-1 min-w-[200px]">
              <span className="inline-block text-[10.5px] sm:text-[11px] font-extrabold px-2.5 py-0.5 rounded-md bg-accent-soft text-accent mb-1">
                {playing.badge}
              </span>
              <h3 className="text-sm sm:text-base font-extrabold">
                {playing.title}
              </h3>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
              {videoId && (
                <a
                  href={`https://www.youtube.com/watch?v=${videoId}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 sm:px-3 py-1.5 rounded-lg text-[11.5px] sm:text-[12.5px] font-bold border-[1.5px] border-border bg-surface-alt hover:border-accent hover:text-accent transition"
                >
                  Mở trên YouTube
                </a>
              )}

              {playing.type === "chapter" && (
                <>
                  <button
                    type="button"
                    onClick={() => setAutoNext((prev) => !prev)}
                    className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-[11.5px] sm:text-[12px] font-bold border-[1.5px] transition ${
                      autoNext
                        ? "border-accent bg-accent-soft text-accent"
                        : "border-border bg-surface-alt text-muted hover:border-accent"
                    }`}
                  >
                    {autoNext ? "Tự chuyển tập: Bật" : "Tự chuyển tập: Tắt"}
                  </button>

                  <button
                    type="button"
                    disabled={!hasPrev}
                    onClick={onPrev}
                    className="px-2.5 sm:px-3 py-1.5 rounded-lg text-[11.5px] sm:text-[12.5px] font-bold border-[1.5px] border-border bg-surface-alt hover:border-accent hover:text-accent disabled:opacity-45 disabled:cursor-not-allowed transition"
                  >
                    ◀ Tập trước
                  </button>

                  <button
                    type="button"
                    disabled={!hasNext}
                    onClick={onNext}
                    className="px-2.5 sm:px-3 py-1.5 rounded-lg text-[11.5px] sm:text-[12.5px] font-bold border-[1.5px] border-border bg-surface-alt hover:border-accent hover:text-accent disabled:opacity-45 disabled:cursor-not-allowed transition"
                  >
                    Tập sau ▶
                  </button>
                </>
              )}
            </div>
          </div>

          {creditItems.length > 0 && (
            <div className="px-3.5 sm:px-4 py-2.5 border-t border-dashed border-border bg-surface-alt/60 flex items-center gap-1.5 sm:gap-2 flex-wrap">
              <span className="text-[10.5px] sm:text-[11px] font-extrabold uppercase tracking-wider text-muted mr-1">
                Credits:
              </span>
              {creditItems.map((item) => (
                <span
                  key={item.label}
                  className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full text-[11px] sm:text-xs border border-border bg-surface"
                >
                  <span className="font-extrabold text-accent">
                    {item.label}:
                  </span>
                  <span className="font-bold">{item.value}</span>
                </span>
              ))}
            </div>
          )}
        </>
      )}
    </section>
  );
}