import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import { useSocial } from "../../contexts/SocialContext";
import { resolveImageUrl } from "../../utils/helpers";

export default function FriendsSection() {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const {
    friends,
    incomingRequests,
    outgoingRequests,
    sendFriendRequestById,
    acceptFriendRequest,
    removeFriendship,
  } = useSocial();

  const [friendCodeInput, setFriendCodeInput] = useState("");
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });
  const [copiedOwnId, setCopiedOwnId] = useState(false);

  const handleCopyOwnId = async () => {
    if (!currentUser?.gameId) return;
    try {
      await navigator.clipboard.writeText(currentUser.gameId);
      setCopiedOwnId(true);
      setTimeout(() => setCopiedOwnId(false), 1600);
    } catch {
      // ignore
    }
  };

  const handleSendRequest = async (e) => {
    e.preventDefault();
    setFeedback({ type: "", text: "" });
    setSending(true);
    const res = await sendFriendRequestById(friendCodeInput);
    setSending(false);

    if (!res.ok) {
      setFeedback({ type: "error", text: res.message });
    } else {
      setFeedback({ type: "success", text: res.message });
      setFriendCodeInput("");
    }
  };

  return (
    <section className="rounded-2xl bg-surface border-[1.5px] border-border p-5 sekai-shadow space-y-5 mt-5">
      <div className="flex items-center justify-between gap-3 flex-wrap border-b border-border pb-3">
        <div>
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-accent flex items-center gap-2">
            <span>🤝</span>
            <span>Bạn bè & Kết bạn ({friends.length})</span>
          </h2>
          <p className="text-xs text-muted mt-0.5">
            Chia sẻ ID của bạn hoặc nhập ID 8 chữ số của bạn bè để kết nối
          </p>
        </div>

        {currentUser?.gameId && (
          <button
            type="button"
            onClick={handleCopyOwnId}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold bg-surface-alt border border-border hover:border-accent transition"
          >
            <span className="text-muted">ID của bạn:</span>
            <span className="font-mono font-black text-accent">
              {currentUser.gameId}
            </span>
            <span>{copiedOwnId ? "✓" : "📋"}</span>
          </button>
        )}
      </div>

      {/* Ô gửi lời mời kết bạn bằng ID */}
      <form onSubmit={handleSendRequest} className="space-y-2">
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={friendCodeInput}
            onChange={(e) => setFriendCodeInput(e.target.value)}
            placeholder="Nhập ID 8 số của người muốn kết bạn..."
            className="flex-1 px-4 py-2.5 rounded-full text-xs border-[1.5px] border-border bg-surface-alt outline-none focus:border-accent font-mono"
          />
          <button
            type="submit"
            disabled={sending}
            className="px-5 py-2.5 rounded-full text-xs font-extrabold bg-accent text-white hover:brightness-105 disabled:opacity-50 transition shrink-0"
          >
            {sending ? "⏳ Đang gửi..." : "➕ Gửi lời mời kết bạn"}
          </button>
        </div>

        {feedback.text && (
          <p
            className={`text-xs font-bold px-3 py-1.5 rounded-lg ${
              feedback.type === "error"
                ? "text-rose-500 bg-rose-500/10"
                : "text-emerald-600 bg-emerald-500/10"
            }`}
          >
            {feedback.text}
          </p>
        )}
      </form>

      {/* Lời mời kết bạn đang chờ bạn duyệt */}
      {incomingRequests.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-xs font-extrabold text-amber-600 dark:text-amber-400 uppercase tracking-wider">
            📩 Lời mời kết bạn đến ({incomingRequests.length})
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {incomingRequests.map(({ friendshipId, user }) => (
              <div
                key={friendshipId}
                className="flex items-center justify-between gap-3 p-3 rounded-xl bg-accent-soft/50 border border-accent/40"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {user.avatar_url ? (
                    <img
                      src={resolveImageUrl(user.avatar_url)}
                      alt={user.display_name}
                      referrerPolicy="no-referrer"
                      className="w-10 h-10 rounded-full object-cover shrink-0 border border-border"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-accent text-white font-black flex items-center justify-center shrink-0">
                      {(user.display_name || "U").charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold truncate">
                      {user.display_name}
                    </div>
                    <div className="text-[11px] font-mono text-muted">
                      ID: {user.game_id}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => acceptFriendRequest(friendshipId)}
                    className="px-3 py-1.5 rounded-lg text-xs font-extrabold bg-emerald-500 text-white hover:brightness-105 transition"
                  >
                    ✓ Chấp nhận
                  </button>
                  <button
                    type="button"
                    onClick={() => removeFriendship(friendshipId)}
                    className="px-2.5 py-1.5 rounded-lg text-xs font-bold border border-rose-500/30 text-rose-500 hover:bg-rose-500 hover:text-white transition"
                  >
                    ✕
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Lời mời đã gửi đi */}
      {outgoingRequests.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-xs font-extrabold text-muted uppercase tracking-wider">
            ⏳ Đã gửi lời mời ({outgoingRequests.length})
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {outgoingRequests.map(({ friendshipId, user }) => (
              <div
                key={friendshipId}
                className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-surface-alt border border-border"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {user.avatar_url && (
                    <img
                      src={resolveImageUrl(user.avatar_url)}
                      alt={user.display_name}
                      referrerPolicy="no-referrer"
                      className="w-9 h-9 rounded-full object-cover shrink-0"
                    />
                  )}
                  <div className="min-w-0">
                    <div className="text-xs font-bold truncate">
                      {user.display_name}
                    </div>
                    <div className="text-[11px] font-mono text-muted">
                      ID: {user.game_id}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => removeFriendship(friendshipId)}
                  className="px-3 py-1 rounded-lg text-[11px] font-bold border border-border hover:border-rose-500 hover:text-rose-500 transition shrink-0"
                >
                  Hủy lời mời
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Danh sách Bạn bè */}
      <div className="space-y-2">
        <h3 className="text-xs font-extrabold text-muted uppercase tracking-wider">
          👥 Danh sách bạn bè
        </h3>

        {friends.length === 0 ? (
          <p className="text-xs text-muted py-6 text-center rounded-xl border border-dashed border-border">
            Bạn chưa kết bạn với ai. Hãy thử nhập ID của bạn bè ở ô trên nhé!
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {friends.map(({ friendshipId, user }) => (
              <div
                key={friendshipId}
                className="p-3 rounded-xl bg-surface-alt border-[1.5px] border-border flex items-center justify-between gap-2.5"
              >
                <div
                  onClick={() => navigate(`/profile/${user.id}`)}
                  className="flex items-center gap-2.5 min-w-0 cursor-pointer group"
                >
                  {user.avatar_url ? (
                    <img
                      src={resolveImageUrl(user.avatar_url)}
                      alt={user.display_name}
                      referrerPolicy="no-referrer"
                      className="w-11 h-11 rounded-full object-cover shrink-0 border-2 border-accent/60 group-hover:scale-105 transition"
                    />
                  ) : (
                    <div className="w-11 h-11 rounded-full bg-accent text-white font-black flex items-center justify-center shrink-0">
                      {(user.display_name || "U").charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold truncate group-hover:text-accent transition">
                      {user.display_name}
                    </div>
                    {user.title_badge && (
                      <div className="text-[10px] font-bold text-accent truncate">
                        ✦ {user.title_badge}
                      </div>
                    )}
                    <div className="text-[10.5px] font-mono text-muted">
                      ID: {user.game_id}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => navigate(`/profile/${user.id}`)}
                    className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-surface border border-border hover:border-accent hover:text-accent transition"
                  >
                    Xem
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (
                        window.confirm(
                          `Hủy kết bạn với ${user.display_name}?`
                        )
                      ) {
                        removeFriendship(friendshipId);
                      }
                    }}
                    className="px-2 py-1.5 rounded-lg text-[11px] font-bold border border-rose-500/30 text-rose-500 hover:bg-rose-500 hover:text-white transition"
                    title="Hủy kết bạn"
                  >
                    ✕
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}