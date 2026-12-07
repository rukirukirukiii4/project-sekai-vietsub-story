import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
} from "react";
import { supabase } from "../lib/supabase";
import { useAuth } from "./AuthContext";

const SocialContext = createContext(null);

export function SocialProvider({ children }) {
  const { currentUser } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [friendships, setFriendships] = useState([]);
  const [loadingSocial, setLoadingSocial] = useState(false);

  const fetchSocialData = useCallback(async () => {
    if (!currentUser?.id) {
      setNotifications([]);
      setFriendships([]);
      return;
    }

    setLoadingSocial(true);
    try {
      const [notifRes, friendRes] = await Promise.all([
        supabase
          .from("notifications")
          .select(
            "*, actor:profiles!actor_id(id, display_name, avatar_url, game_id)"
          )
          .eq("user_id", currentUser.id)
          .order("created_at", { ascending: false })
          .limit(30),
        supabase
          .from("friendships")
          .select(
            "*, requester:profiles!requester_id(id, display_name, avatar_url, game_id, title_badge, cover_char_id), addressee:profiles!addressee_id(id, display_name, avatar_url, game_id, title_badge, cover_char_id)"
          )
          .or(
            `requester_id.eq.${currentUser.id},addressee_id.eq.${currentUser.id}`
          )
          .order("created_at", { ascending: false }),
      ]);

      if (!notifRes.error && notifRes.data) {
        setNotifications(notifRes.data);
      }
      if (!friendRes.error && friendRes.data) {
        setFriendships(friendRes.data);
      }
    } catch (err) {
      console.error("Lỗi tải dữ liệu bạn bè / thông báo:", err);
    } finally {
      setLoadingSocial(false);
    }
  }, [currentUser?.id]);

  // Tải dữ liệu & lắng nghe Realtime khi có thông báo/kết bạn mới
  useEffect(() => {
    fetchSocialData();

    if (!currentUser?.id) return;

    const channel = supabase
      .channel(`social_${currentUser.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${currentUser.id}`,
        },
        () => {
          fetchSocialData();
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "friendships",
        },
        () => {
          fetchSocialData();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [currentUser?.id, fetchSocialData]);

  // Phân loại danh sách bạn bè & lời mời
  const { friends, incomingRequests, outgoingRequests } = useMemo(() => {
    const accepted = [];
    const incoming = [];
    const outgoing = [];

    if (!currentUser?.id) {
      return { friends: accepted, incomingRequests: incoming, outgoingRequests: outgoing };
    }

    friendships.forEach((f) => {
      const isRequester = f.requester_id === currentUser.id;
      const otherUser = isRequester ? f.addressee : f.requester;
      if (!otherUser) return;

      if (f.status === "accepted") {
        accepted.push({ friendshipId: f.id, user: otherUser, createdAt: f.created_at });
      } else if (f.status === "pending") {
        if (isRequester) {
          outgoing.push({ friendshipId: f.id, user: otherUser, createdAt: f.created_at });
        } else {
          incoming.push({ friendshipId: f.id, user: otherUser, createdAt: f.created_at });
        }
      }
    });

    return {
      friends: accepted,
      incomingRequests: incoming,
      outgoingRequests: outgoing,
    };
  }, [friendships, currentUser?.id]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.is_read).length,
    [notifications]
  );

  // Gửi lời mời kết bạn theo ID 8 chữ số
  const sendFriendRequestById = async (targetGameId) => {
    if (!currentUser?.id) {
      return { ok: false, message: "Bạn cần đăng nhập trước." };
    }

    const code = String(targetGameId || "").trim();
    if (!code) {
      return { ok: false, message: "Vui lòng nhập ID bạn bè." };
    }
    if (code === currentUser.gameId) {
      return { ok: false, message: "Bạn không thể kết bạn với chính mình." };
    }

    const { data: targetUser, error: findErr } = await supabase
      .from("profiles")
      .select("id, display_name, game_id")
      .eq("game_id", code)
      .maybeSingle();

    if (findErr) {
      return { ok: false, message: "Lỗi tìm kiếm: " + findErr.message };
    }
    if (!targetUser) {
      return { ok: false, message: `Không tìm thấy tài khoản nào có ID "${code}".` };
    }

    // Kiểm tra xem đã kết bạn hay có lời mời trước đó chưa
    const existing = friendships.find(
      (f) =>
        (f.requester_id === currentUser.id && f.addressee_id === targetUser.id) ||
        (f.requester_id === targetUser.id && f.addressee_id === currentUser.id)
    );

    if (existing) {
      if (existing.status === "accepted") {
        return {
          ok: false,
          message: `Bạn và ${targetUser.display_name} đã là bạn bè rồi!`,
        };
      }
      if (existing.requester_id === currentUser.id) {
        return {
          ok: false,
          message: `Bạn đã gửi lời mời tới ${targetUser.display_name} trước đó rồi.`,
        };
      }
      return {
        ok: false,
        message: `${targetUser.display_name} đã gửi lời mời cho bạn rồi, hãy bấm Chấp nhận ở danh sách bên dưới!`,
      };
    }

    const { error: insertErr } = await supabase.from("friendships").insert({
      requester_id: currentUser.id,
      addressee_id: targetUser.id,
      status: "pending",
    });

    if (insertErr) {
      return { ok: false, message: "Không gửi được lời mời: " + insertErr.message };
    }

    await fetchSocialData();
    return {
      ok: true,
      message: `✓ Đã gửi lời mời kết bạn tới ${targetUser.display_name}!`,
    };
  };

  const acceptFriendRequest = async (friendshipId) => {
    const { error } = await supabase
      .from("friendships")
      .update({ status: "accepted", updated_at: new Date().toISOString() })
      .eq("id", friendshipId);

    if (error) return { ok: false, message: error.message };
    await fetchSocialData();
    return { ok: true };
  };

  const removeFriendship = async (friendshipId) => {
    const { error } = await supabase
      .from("friendships")
      .delete()
      .eq("id", friendshipId);

    if (error) return { ok: false, message: error.message };
    await fetchSocialData();
    return { ok: true };
  };

  const markNotificationRead = async (notifId) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === notifId ? { ...n, is_read: true } : n))
    );
    await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("id", notifId);
  };

  const markAllNotificationsRead = async () => {
    if (!currentUser?.id) return;
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("user_id", currentUser.id)
      .eq("is_read", false);
  };

  const deleteNotification = async (notifId) => {
    setNotifications((prev) => prev.filter((n) => n.id !== notifId));
    await supabase.from("notifications").delete().eq("id", notifId);
  };

  return (
    <SocialContext.Provider
      value={{
        notifications,
        unreadCount,
        friends,
        incomingRequests,
        outgoingRequests,
        loadingSocial,
        refreshSocial: fetchSocialData,
        sendFriendRequestById,
        acceptFriendRequest,
        removeFriendship,
        markNotificationRead,
        markAllNotificationsRead,
        deleteNotification,
      }}
    >
      {children}
    </SocialContext.Provider>
  );
}

export function useSocial() {
  const ctx = useContext(SocialContext);
  if (!ctx) throw new Error("useSocial phải được dùng bên trong SocialProvider");
  return ctx;
}