import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useData } from "../contexts/DataContext";
import CloudinaryManager from "../components/admin/CloudinaryManager";
import StoryBuilder from "../components/admin/StoryBuilder";
import SideStoryBuilder from "../components/admin/SideStoryBuilder";

export default function AdminPage() {
  const navigate = useNavigate();
  const {
    dataLoading,
    isUsingDbEvents,
    isUsingDbChars,
    migrateJsonToSupabase,
  } = useData();

  const [adminTab, setAdminTab] = useState("media"); // "media" | "story" | "side_story"
  const [migrating, setMigrating] = useState(false);

  const handleMigrateJson = async () => {
    const ok = window.confirm(
      "Thao tác này chỉ thêm các bản ghi còn thiếu từ file JSON lên Supabase (không ghi đè các mục đã có). Bạn muốn tiếp tục?"
    );
    if (!ok) return;
    setMigrating(true);
    const res = await migrateJsonToSupabase();
    setMigrating(false);

    if (!res.ok) {
      alert(res.message);
    } else {
      alert(
        `Hoàn tất đồng bộ JSON. Đã xử lý ${res.counts.events} Events, ${res.counts.characters} Nhân vật và ${res.counts.sideStories} Side Stories; bản ghi đã có được giữ nguyên.`
      );
    }
  };

  return (
    <div className="space-y-5">
      {/* Thanh trên cùng + Bộ chuyển 3 Tab */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate("/")}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold border-[1.5px] border-border bg-surface hover:border-accent hover:text-accent transition"
          >
            Về trang chủ
          </button>
          <div>
            <h1 className="text-xl font-black flex items-center gap-2">
              <span>Trang Quản Trị</span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-400 text-slate-900">
                ADMIN
              </span>
            </h1>
            <p className="text-xs text-muted">
              Quản lý kho ảnh & BGM Cloudinary, Event Story và Side Story
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap p-1 rounded-full bg-surface border-[1.5px] border-border sekai-shadow">
          {[
            { id: "media", label: "Kho Cloudinary" },
            { id: "story", label: "Tạo Story mới" },
            { id: "side_story", label: "Side Story" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setAdminTab(tab.id)}
              className={`px-4 py-2 rounded-full text-xs font-extrabold transition ${
                adminTab === tab.id
                  ? "bg-accent text-white shadow-sm"
                  : "text-muted hover:text-[var(--text)]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Đồng bộ 1 lần từ JSON lên Supabase nếu DB chưa có dữ liệu */}
      {!dataLoading && (!isUsingDbEvents || !isUsingDbChars) && (
        <div className="p-4 rounded-2xl bg-amber-500/10 border-[1.5px] border-amber-500/40 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs space-y-0.5">
            <div className="font-extrabold text-amber-700 dark:text-amber-300">
              Database Supabase chưa có dữ liệu từ file JSON cũ
            </div>
            <div className="text-muted">
              Bấm nút bên cạnh 1 lần duy nhất để đẩy toàn bộ dữ liệu trong{" "}
              <code>events.json</code> và <code>characters.json</code> lên
              Supabase.
            </div>
          </div>
          <button
            type="button"
            disabled={migrating}
            onClick={handleMigrateJson}
            className="px-4 py-2 rounded-full text-xs font-black bg-amber-400 text-slate-900 hover:brightness-105 disabled:opacity-50 transition"
          >
            {migrating ? "Đang đồng bộ..." : "Đồng bộ JSON lên Supabase"}
          </button>
        </div>
      )}

      <div className={adminTab === "media" ? "block" : "hidden"}>
        <CloudinaryManager />
      </div>

      <div className={adminTab === "story" ? "block" : "hidden"}>
        <StoryBuilder isActive={adminTab === "story"} />
      </div>

      <div className={adminTab === "side_story" ? "block" : "hidden"}>
        <SideStoryBuilder />
      </div>
    </div>
  );
}