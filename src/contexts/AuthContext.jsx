import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
} from "react";
import { supabase } from "../lib/supabase";
import { useLocalStorage } from "../hooks/useLocalStorage";

const AuthContext = createContext(null);

function formatSupabaseUser(user, profile = null) {
  if (!user) return null;
  const googleAvatar =
    user.user_metadata?.avatar_url || user.user_metadata?.picture || "";
  const googleName =
    user.user_metadata?.full_name ||
    user.user_metadata?.name ||
    user.user_metadata?.display_name ||
    user.email?.split("@")[0] ||
    "User";

  return {
    id: user.id,
    email: user.email,
    role: profile?.role || "guest",
    displayName: profile?.display_name || googleName,
    avatarUrl: profile?.avatar_url || googleAvatar,
    googleAvatarUrl: googleAvatar,
    coverCharId: profile?.cover_char_id || "miku",
    bio: profile?.bio || "",
    titleBadge: profile?.title_badge || "",
    favoriteUnit: profile?.favorite_unit || "",
    oshiCharId: profile?.oshi_char_id || "",
    gameId: profile?.game_id || "",
    createdAt: profile?.created_at || user.created_at,
  };
}

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [cloudProgress, setCloudProgress] = useState({});
  const [guestProgress, setGuestProgress] = useLocalStorage(
    "sekai_guest_progress_v1",
    {}
  );
  const sessionSyncIdRef = useRef(0);
  const cloudProgressRef = useRef({});

  const fetchUserProgress = useCallback(async (userId) => {
    if (!userId) return {};

    const { data, error } = await supabase
      .from("reading_progress")
      .select("event_id, ep_index")
      .eq("user_id", userId);

    if (error) {
      console.error("Lỗi tải tiến độ từ Supabase:", error.message);
      return null;
    }

    const mapped = {};
    (data || []).forEach((row) => {
      if (!mapped[row.event_id]) mapped[row.event_id] = {};
      mapped[row.event_id][row.ep_index] = true;
    });
    return mapped;
  }, []);

  const fetchUserProfile = useCallback(async (userId) => {
    if (!userId) return null;

    const { data, error } = await supabase
      .from("profiles")
      .select(
        "role, display_name, avatar_url, cover_char_id, bio, title_badge, favorite_unit, oshi_char_id, game_id, created_at"
      )
      .eq("id", userId)
      .maybeSingle();

    if (error) {
      console.error("Lỗi tải profile user:", error.message);
      return null;
    }
    return data;
  }, []);

  useEffect(() => {
    let mounted = true;

    const syncSession = async (session) => {
      const syncId = ++sessionSyncIdRef.current;

      if (!session?.user) {
        if (!mounted) return;
        cloudProgressRef.current = {};
        setCurrentUser(null);
        setCloudProgress({});
        setAuthLoading(false);
        return;
      }

      const [profileData, progressData] = await Promise.all([
        fetchUserProfile(session.user.id),
        fetchUserProgress(session.user.id),
      ]);

      if (!mounted || syncId !== sessionSyncIdRef.current) return;
      const nextProgress = progressData || {};
      cloudProgressRef.current = nextProgress;
      setCloudProgress(nextProgress);
      setCurrentUser(formatSupabaseUser(session.user, profileData));
      setAuthLoading(false);
    };

    supabase.auth.getSession().then(({ data: { session } }) => {
      syncSession(session);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      syncSession(session);
    });

    return () => {
      mounted = false;
      sessionSyncIdRef.current += 1;
      subscription.unsubscribe();
    };
  }, [fetchUserProgress, fetchUserProfile]);

  const loginWithGoogleIdToken = async (token, nonce) => {
    const { error } = await supabase.auth.signInWithIdToken({
      provider: "google",
      token,
      nonce,
    });

    if (error) {
      return { ok: false, message: error.message };
    }
    return { ok: true };
  };

  const logout = async () => {
    window.google?.accounts?.id?.disableAutoSelect?.();
    await supabase.auth.signOut();
    cloudProgressRef.current = {};
    setCurrentUser(null);
    setCloudProgress({});
  };

  const updateProfile = useCallback(
    async (updates) => {
      if (!currentUser) {
        return { ok: false, message: "Bạn chưa đăng nhập." };
      }

      const dbPayload = {};
      if (updates.displayName !== undefined) {
        dbPayload.display_name = updates.displayName.trim();
      }
      if (updates.avatarUrl !== undefined) {
        dbPayload.avatar_url = updates.avatarUrl;
      }
      if (updates.coverCharId !== undefined) {
        dbPayload.cover_char_id = updates.coverCharId;
      }
      if (updates.bio !== undefined) {
        dbPayload.bio = updates.bio.trim();
      }
      if (updates.titleBadge !== undefined) {
        dbPayload.title_badge = updates.titleBadge.trim();
      }
      if (updates.favoriteUnit !== undefined) {
        dbPayload.favorite_unit = updates.favoriteUnit;
      }
      if (updates.oshiCharId !== undefined) {
        dbPayload.oshi_char_id = updates.oshiCharId;
      }
      if (updates.gameId !== undefined) {
        dbPayload.game_id = updates.gameId.trim();
      }

      const { error } = await supabase
        .from("profiles")
        .update(dbPayload)
        .eq("id", currentUser.id);

      if (error) {
        return { ok: false, message: error.message };
      }

      setCurrentUser((prev) =>
        prev
          ? {
              ...prev,
              ...updates,
              displayName:
                updates.displayName !== undefined
                  ? updates.displayName.trim() || prev.displayName
                  : prev.displayName,
            }
          : null
      );

      return { ok: true };
    },
    [currentUser]
  );

  const markChapterWatched = useCallback(
    async (eventId, epIndex) => {
      if (!eventId || epIndex === null || epIndex === undefined) return;

      if (!currentUser) {
        setGuestProgress((prev) => {
          if (prev[eventId]?.[epIndex]) return prev;
          return {
            ...prev,
            [eventId]: {
              ...(prev[eventId] || {}),
              [epIndex]: true,
            },
          };
        });
        return;
      }

      if (cloudProgressRef.current[eventId]?.[epIndex]) return;

      const nextMap = {
        ...cloudProgressRef.current,
        [eventId]: {
          ...(cloudProgressRef.current[eventId] || {}),
          [epIndex]: true,
        },
      };
      cloudProgressRef.current = nextMap;
      setCloudProgress(nextMap);

      const { error } = await supabase.from("reading_progress").upsert(
        {
          user_id: currentUser.id,
          event_id: eventId,
          ep_index: epIndex,
        },
        {
          onConflict: "user_id,event_id,ep_index",
          ignoreDuplicates: true,
        }
      );

      if (error) {
        console.error("Lỗi lưu tiến độ lên Supabase:", error.message);
      }
    },
    [currentUser, setGuestProgress]
  );

  const getEventProgress = useCallback(
    (event) => {
      const activeMap = currentUser ? cloudProgress : guestProgress;
      const totalCount = event?.chapters?.length || 0;
      const watchedChapters = activeMap[event?.id] || {};
      const watchedCount = (event?.chapters || []).filter(
        (_, idx) => !!watchedChapters[idx]
      ).length;
      const percent =
        totalCount === 0 ? 0 : Math.round((watchedCount / totalCount) * 100);

      return {
        watchedCount,
        totalCount,
        percent,
        watchedChapters,
      };
    },
    [currentUser, cloudProgress, guestProgress]
  );

  const role = currentUser?.role || "guest";
  const isAdmin = Boolean(currentUser && role === "admin");

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        role,
        isAdmin,
        authLoading,
        loginWithGoogleIdToken,
        logout,
        updateProfile,
        markChapterWatched,
        getEventProgress,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth phải được dùng bên trong AuthProvider");
  return ctx;
}