import { useEffect, useRef } from "react";
import { extractYouTubeId } from "../../utils/helpers";

export default function VideoPlayer({
  playing,
  hasPrev,
  hasNext,
  onPrev,
  onNext,
  onVideoPlay,
}) {
  const videoId = playing ? extractYouTubeId(playing.youtube) : null;
  const iframeRef = useRef(null);
  const ytReadyRef = useRef(false);

  useEffect(() => {
    ytReadyRef.current = false;
    if (!videoId) return;

    const handleMessage = (e) => {
      if (e.origin !== "https://www.youtube.com") return;
      if (
        iframeRef.current?.contentWindow &&
        e.source !== iframeRef.current.contentWindow
      ) {
        return;
      }

      try {
        const data = typeof e.data === "string" ? JSON.parse(e.data) : e.data;
        if (data?.event === "onReady" || data?.event === "initialDelivery") {
          ytReadyRef.current = true;
        }
        if (
          (data?.event === "infoDelivery" && data?.info?.playerState === 1) ||
          (data?.event === "onStateChange" && data?.info === 1)
        ) {
          onVideoPlay?.();
        }
      } catch {
        // Bỏ qua message không phải JSON
      }
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [videoId, onVideoPlay]);

  const sendListening = () => {
    iframeRef.current?.contentWindow?.postMessage(
      JSON.stringify({ event: "listening", id: videoId }),
      "https://www.youtube.com"
    );
  };

  const handleIframeLoad = () => {
    sendListening();
    setTimeout(() => {
      if (!ytReadyRef.current) {
        sendListening();
      }
    }, 500);
  };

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
        {videoId ? (
          <iframe
            key={videoId}
            ref={iframeRef}
            onLoad={handleIframeLoad}
            src={`https://www.youtube.com/embed/${videoId}?rel=0&enablejsapi=1`}
            title={playing?.title || "YouTube Video"}
            referrerPolicy="strict-origin-when-cross-origin"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            className="w-full h-full border-0"
          />
        ) : (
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
                  onClick={() => onVideoPlay?.()}
                  className="px-3 py-1.5 rounded-lg text-[12.5px] font-bold border-[1.5px] border-border bg-surface-alt hover:border-accent hover:text-accent transition"
                >
                  Mở trên YouTube ↗
                </a>
              )}

              {playing.type === "chapter" && (
                <>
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