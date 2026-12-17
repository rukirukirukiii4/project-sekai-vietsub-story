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

const CLOUD_SYNC_INTERVAL_MS = 5000;
const GUEST_SYNC_INTERVAL_MS = 3000;
const COMPLETION_THRESHOLD = 0.95;

function normalizeProgressRecord(raw) {
  if (!raw) return null;
  if (raw === true) {
    return {
      watchedSeconds: 0,
      resumeSeconds: 0,
      durationSeconds: 0,
      completed: true,
      updatedAt: null,
    };
  }
  if (typeof raw !== "object") return null;

  return {
    watchedSeconds: Math.max(0, Number(raw.watchedSeconds) || 0),
    resumeSeconds: Math.max(0, Number(raw.resumeSeconds) || 0),
    durationSeconds: Math.max(0, Number(raw.durationSeconds) || 0),
    completed: Boolean(raw.completed),
    updatedAt: raw.updatedAt || null,
  };
}

function computeNextProgressRecord(
  prevRaw,
  { currentTime = 0, duration = 0, ended = false }
) {
  const prev = normalizeProgressRecord(prevRaw) || {
    watchedSeconds: 0,
    resumeSeconds: 0,
    durationSeconds: 0,
    completed: false,
    updatedAt: null,
  };

  const cleanCurrent = Math.max(0, Number(currentTime) || 0);
  const cleanDuration = Math.max(0, Number(duration) || 0);
  const effectiveDuration =
    cleanDuration > 0 ? cleanDuration : prev.durationSeconds;

  let nextWatched = Math.max(prev.watchedSeconds, cleanCurrent);
  if (effectiveDuration > 0) {
    nextWatched = Math.min(effectiveDuration, nextWatched);
  }

  const reachedEnd =
    Boolean(ended) ||
    (effectiveDuration > 0 &&
      nextWatched / effectiveDuration >= COMPLETION_THRESHOLD);
  const isCompleted = prev.completed || reachedEnd;

  const isAtFinalSeconds =
    effectiveDuration > 0 && cleanCurrent >= effectiveDuration - 3;
  const nextResume =
    ended || isAtFinalSeconds ? 0 : Math.floor(cleanCurrent);

  const changed =
    Math.abs(nextWatched - prev.watchedSeconds) >= 1 ||
    Math.abs(nextResume - prev.resumeSeconds) >= 1 ||
    Math.abs(effectiveDuration - prev.durationSeconds) >= 1 ||
    isCompleted !== prev.completed;

  return {
    prev,
    changed,
    becameCompleted: isCompleted && !prev.completed,
    record: {
      watchedSeconds: isCompleted && effectiveDuration > 0 ? effectiveDuration : nextWatched,
      resumeSeconds: nextResume,
      durationSeconds: effectiveDuration,
      completed: isCompleted,
      updatedAt: new Date().toISOString(),
    },
  };
}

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
  const [guestLiveProgress, setGuestLiveProgress] = useState(guestProgress);

  const sessionSyncIdRef = useRef(0);
  const cloudProgressRef = useRef({});
  const guestLiveRef = useRef(guestProgress);
  const lastSyncTimestampRef = useRef({});

  useEffect(() => {
    guestLiveRef.current = guestProgress;
    setGuestLiveProgress(guestProgress);
  }, [guestProgress]);

  const fetchUserProgress = useCallback(async (userId) => {
    if (!userId) return {};

    const { data, error } = await supabase
      .from("reading_progress")
      .select(
        "event_id, ep_index, watched_seconds, resume_seconds, duration_seconds, completed, updated_at"
      )
      .eq("user_id", userId);

    if (error) {
      console.error("Lỗi tải tiến độ từ Supabase:", error.message);
      return null;
    }

    const mapped = {};
    (data || []).forEach((row) => {
      if (!mapped[row.event_id]) mapped[row.event_id] = {};
      mapped[row.event_id][row.ep_index] = {
        watchedSeconds: Number(row.watched_seconds) || 0,
        resumeSeconds: Number(row.resume_seconds) || 0,
        durationSeconds: Number(row.duration_seconds) || 0,
        completed: Boolean(row.completed),
        updatedAt: row.updated_at || null,
      };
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

  // Lưu tiến độ xem theo thời lượng & vị trí giây dừng (hỗ trợ cả Guest & Cloud)
  const saveChapterProgress = useCallback(
    async (
      eventId,
      epIndex,
      { currentTime = 0, duration = 0, ended = false, forceSync = false } = {}
    ) => {
      if (!eventId || epIndex === null || epIndex === undefined) return;

      const syncKey = `${currentUser?.id || "guest"}__${eventId}__${epIndex}`;
      const now = Date.now();
      const lastSync = lastSyncTimestampRef.current[syncKey] || 0;

      if (!currentUser) {
        const { changed, becameCompleted, record } = computeNextProgressRecord(
          guestLiveRef.current[eventId]?.[epIndex],
          { currentTime, duration, ended }
        );

        if (changed) {
          const nextMap = {
            ...guestLiveRef.current,
            [eventId]: {
              ...(guestLiveRef.current[eventId] || {}),
              [epIndex]: record,
            },
          };
          guestLiveRef.current = nextMap;
          setGuestLiveProgress(nextMap);

          if (
            forceSync ||
            becameCompleted ||
            now - lastSync >= GUEST_SYNC_INTERVAL_MS
          ) {
            lastSyncTimestampRef.current[syncKey] = now;
            setGuestProgress(nextMap);
          }
        } else if (forceSync && now - lastSync >= 1000) {
          lastSyncTimestampRef.current[syncKey] = now;
          setGuestProgress(guestLiveRef.current);
        }
        return;
      }

      const { changed, becameCompleted, record } = computeNextProgressRecord(
        cloudProgressRef.current[eventId]?.[epIndex],
        { currentTime, duration, ended }
      );

      if (changed) {
        const nextMap = {
          ...cloudProgressRef.current,
          [eventId]: {
            ...(cloudProgressRef.current[eventId] || {}),
            [epIndex]: record,
          },
        };
        cloudProgressRef.current = nextMap;
        setCloudProgress(nextMap);
      }

      const shouldSyncCloud =
        forceSync ||
        becameCompleted ||
        (changed && now - lastSync >= CLOUD_SYNC_INTERVAL_MS);

      if (!shouldSyncCloud) return;

      lastSyncTimestampRef.current[syncKey] = now;

      const latest = cloudProgressRef.current[eventId]?.[epIndex] || record;
      const { error } = await supabase.from("reading_progress").upsert(
        {
          user_id: currentUser.id,
          event_id: eventId,
          ep_index: epIndex,
          watched_seconds: latest.watchedSeconds,
          resume_seconds: latest.resumeSeconds,
          duration_seconds: latest.durationSeconds,
          completed: latest.completed,
          updated_at: latest.updatedAt || new Date().toISOString(),
        },
        {
          onConflict: "user_id,event_id,ep_index",
        }
      );

      if (error) {
        console.error("Lỗi lưu tiến độ lên Supabase:", error.message);
      }
    },
    [currentUser, setGuestProgress]
  );

  const markChapterWatched = useCallback(
    async (eventId, epIndex) => {
      await saveChapterProgress(eventId, epIndex, {
        ended: true,
        forceSync: true,
      });
    },
    [saveChapterProgress]
  );

  const getEventProgress = useCallback(
    (event) => {
      const activeMap = currentUser ? cloudProgress : guestLiveProgress;
      const chapters = event?.chapters || [];
      const totalCount = chapters.length;
      const eventRecords = activeMap[event?.id] || {};

      let watchedCount = 0;
      let completedEquivalent = 0;
      const watchedChapters = {};
      const chapterDetails = {};

      chapters.forEach((_, idx) => {
        const rec = normalizeProgressRecord(eventRecords[idx]);
        if (!rec) {
          chapterDetails[idx] = {
            watchedSeconds: 0,
            resumeSeconds: 0,
            durationSeconds: 0,
            completed: false,
            percent: 0,
            updatedAt: null,
          };
          return;
        }

        const ratio = rec.completed
          ? 1
          : rec.durationSeconds > 0
          ? Math.min(1, Math.max(0, rec.watchedSeconds / rec.durationSeconds))
          : 0;

        if (rec.completed) {
          watchedCount += 1;
          watchedChapters[idx] = true;
        }
        completedEquivalent += ratio;

        chapterDetails[idx] = {
          watchedSeconds: rec.watchedSeconds,
          resumeSeconds: rec.resumeSeconds,
          durationSeconds: rec.durationSeconds,
          completed: rec.completed,
          percent: Math.round(ratio * 100),
          updatedAt: rec.updatedAt,
        };
      });

      const percent =
        totalCount === 0
          ? 0
          : watchedCount === totalCount
          ? 100
          : Math.min(99, Math.round((completedEquivalent / totalCount) * 100));

      return {
        watchedCount,
        completedEquivalent,
        totalCount,
        percent,
        watchedChapters,
        chapterDetails,
      };
    },
    [currentUser, cloudProgress, guestLiveProgress]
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
        saveChapterProgress,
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