import { useNavigate } from "react-router-dom";

export default function NotFoundPage() {
  const navigate = useNavigate();

  return (
    <div className="max-w-md mx-auto my-12 p-8 rounded-2xl bg-surface border-[1.5px] border-dashed border-border text-center sekai-shadow space-y-4">
      <div className="text-5xl font-black text-accent">404</div>
      <h1 className="text-xl font-black">Không tìm thấy trang này</h1>
      <p className="text-xs text-muted leading-relaxed">
        Đường dẫn bạn truy cập không tồn tại hoặc đã bị thay đổi.
      </p>
      <button
        type="button"
        onClick={() => navigate("/")}
        className="px-6 py-2.5 rounded-full text-xs font-extrabold bg-accent text-white hover:brightness-105 transition"
      >
        ← Về trang chủ SEKAI STORY
      </button>
    </div>
  );
}