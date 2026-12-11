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
  onVideoPlay,
}) {
  const videoId = playing ? extractYouTubeId(playing.youtube) : null;
  const [autoNext, setAutoNext] = useLocalStorage(
    "sekai_autoplay_next_v1",
    true
  );

  const playerHostRef = useRef(null);
  const playerRef = useRef(null);
  const playerReadyRef = useRef(false);
  const activeKeyRef = useRef(null);
  const pendingLoadRef = useRef(null);
  const hasEndedRef = useRef(false);

  const autoNextRef = useRef(autoNext);
  const canAutoNextRef = useRef(canAutoNext);
  const onVideoPlayRef = useRef(onVideoPlay);
  const onAutoNextRef = useRef(onAutoNext);

  useEffect(() => {
    autoNextRef.current = autoNext;
  }, [autoNext]);

  useEffect(() => {
    canAutoNextRef.current = canAutoNext;
  }, [canAutoNext]);

  useEffect(() => {
    onVideoPlayRef.current = onVideoPlay;
  }, [onVideoPlay]);

  useEffect(() => {
    onAutoNextRef.current = onAutoNext;
  }, [onAutoNext]);

  const destroyPlayer = () => {
    playerReadyRef.current = false;
    activeKeyRef.current = null;
    pendingLoadRef.current = null;

    if (playerRef.current) {
      try {
        playerRef.current.destroy();
      } catch {
        // Bỏ qua lỗi khi dọn dẹp iframe đã bị gỡ
      }
      playerRef.current = null;
    }

    if (playerHostRef.current) {
      playerHostRef.current.innerHTML = "";
    }
  };

  useEffect(() => {
    return () => {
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
    const playKey = playing?.key || videoId;
    pendingLoadRef.current = { videoId, autoPlay: wantAutoPlay, key: playKey };

    // Tái sử dụng player sẵn có để không reload iframe và giữ quyền autoplay
    if (playerRef.current) {
      if (playerReadyRef.current && activeKeyRef.current !== playKey) {
        activeKeyRef.current = playKey;
        if (wantAutoPlay) {
          playerRef.current.loadVideoById(videoId);
        } else {
          playerRef.current.cueVideoById(videoId);
        }
      }
      return;
    }

    let cancelled = false;

    loadYouTubeIframeApi().then((YT) => {
      if (cancelled || !playerHostRef.current || playerRef.current) return;

      const mountNode = document.createElement("div");
      mountNode.className = "w-full h-full";
      playerHostRef.current.innerHTML = "";
      playerHostRef.current.appendChild(mountNode);

      const initial = pendingLoadRef.current || {
        videoId,
        autoPlay: wantAutoPlay,
        key: playKey,
      };
      activeKeyRef.current = initial.key;

      playerRef.current = new YT.Player(mountNode, {
        width: "100%",
        height: "100%",
        videoId: initial.videoId,
        playerVars: {
          rel: 0,
          autoplay: initial.autoPlay ? 1 : 0,
          origin: window.location.origin,
        },
        events: {
          onReady: (event) => {
            if (cancelled) return;
            playerReadyRef.current = true;

            const latest = pendingLoadRef.current;
            if (latest && latest.key !== initial.key) {
              activeKeyRef.current = latest.key;
              if (latest.autoPlay) {
                event.target.loadVideoById(latest.videoId);
              } else {
                event.target.cueVideoById(latest.videoId);
              }
            }
          },
          onStateChange: (event) => {
            if (event.data === YT.PlayerState.PLAYING) {
              hasEndedRef.current = false;
              onVideoPlayRef.current?.();
            } else if (
              event.data === YT.PlayerState.ENDED &&
              !hasEndedRef.current
            ) {
              hasEndedRef.current = true;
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
  }, [videoId, playing?.key, playing?.autoPlay]);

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
      <div className="relative w-full aspect-video bg-slate-900 grid place-items-center">
        <div
          ref={playerHostRef}
          className={videoId ? "w-full h-full" : "hidden"}
        />

        {!videoId && (
          <div className="text-center text-slate-300 p-6 max-w-md">
            <strong className="block text-base text-white">
              Video đang được cập nhật
            </strong>
          </div>
        )}
      </div>

      {playing && (
        <>
          <div className="p-4 border-t-[1.5px] border-border flex items-center justify-between gap-3 flex-wrap">
            <div className="flex-1 min-w-[200px]">
              <span className="inline-block text-[11px] font-extrabold px-2.5 py-0.5 rounded-md bg-accent-soft text-accent mb-1">
                {playing.badge}
              </span>
              <h3 className="text-base font-extrabold">{playing.title}</h3>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {videoId && (
                <a
                  href={`https://www.youtube.com/watch?v=${videoId}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => onVideoPlayRef.current?.()}
                  className="px-3 py-1.5 rounded-lg text-[12.5px] font-bold border-[1.5px] border-border bg-surface-alt hover:border-accent hover:text-accent transition"
                >
                  Mở trên YouTube
                </a>
              )}

              {playing.type === "chapter" && (
                <>
                  <button
                    type="button"
                    onClick={() => setAutoNext((prev) => !prev)}
                    className={`px-3 py-1.5 rounded-lg text-[12px] font-bold border-[1.5px] transition ${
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
                    className="px-3 py-1.5 rounded-lg text-[12.5px] font-bold border-[1.5px] border-border bg-surface-alt hover:border-accent hover:text-accent disabled:opacity-45 disabled:cursor-not-allowed transition"
                  >
                    ◀ Tập trước
                  </button>

                  <button
                    type="button"
                    disabled={!hasNext}
                    onClick={onNext}
                    className="px-3 py-1.5 rounded-lg text-[12.5px] font-bold border-[1.5px] border-border bg-surface-alt hover:border-accent hover:text-accent disabled:opacity-45 disabled:cursor-not-allowed transition"
                  >
                    Tập sau ▶
                  </button>
                </>
              )}
            </div>
          </div>

          {creditItems.length > 0 && (
            <div className="px-4 py-2.5 border-t border-dashed border-border bg-surface-alt/60 flex items-center gap-2 flex-wrap">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-muted mr-1">
                Credits:
              </span>
              {creditItems.map((item) => (
                <span
                  key={item.label}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs border border-border bg-surface"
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