import { useNavigate } from "react-router-dom";
import { useData } from "../../contexts/DataContext";
import { useBgm } from "../../contexts/BgmContext";

export default function MobileStoryTabs({ activeTab = "events" }) {
  const navigate = useNavigate();
  const { characters } = useData();
  const { stopBgm, playVoice, stopVoice } = useBgm();

  const handleOpenEvents = () => {
    if (activeTab === "events") return;
    stopVoice();
    navigate("/");
  };

  const handleOpenSideStories = () => {
    if (activeTab === "side-stories") return;
    stopBgm();
    const miku = characters.find((c) => c.id === "miku") || characters[0];
    if (miku?.voiceUrl) playVoice(miku.voiceUrl);
    navigate("/side-stories", {
      state: { autoPlayedMiku: Boolean(miku?.voiceUrl) },
    });
  };

  const activeStyle = {
    background: "linear-gradient(135deg, #e05396 0%, #9b4594 100%)",
  };

  return (
    <div className="lg:hidden mb-3">
      <div className="grid grid-cols-2 gap-1 p-1 rounded-full bg-surface border-[1.5px] border-border sekai-shadow">
        <button
          type="button"
          onClick={handleOpenEvents}
          style={activeTab === "events" ? activeStyle : undefined}
          className={`py-2 px-3 rounded-full text-xs font-extrabold transition ${
            activeTab === "events"
              ? "text-white shadow-sm"
              : "text-[var(--text)] hover:text-accent"
          }`}
        >
          Event Story
        </button>

        <button
          type="button"
          data-bgm-ignore-unlock="true"
          onClick={handleOpenSideStories}
          style={activeTab === "side-stories" ? activeStyle : undefined}
          className={`py-2 px-3 rounded-full text-xs font-extrabold transition ${
            activeTab === "side-stories"
              ? "text-white shadow-sm"
              : "text-[var(--text)] hover:text-accent"
          }`}
        >
          Side Story
        </button>
      </div>
    </div>
  );
}