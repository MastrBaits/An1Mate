"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  MY_LIST_UPDATED_EVENT,
  readMyList,
  writeMyList,
} from "./my-list-storage";
import {
  readStoredWatchProgress,
  replaceCachedWatchProgress,
  WATCH_PROGRESS_EVENT,
} from "./watch-progress-storage";
import {
  getSupabaseBrowserClient,
  isSupabaseConfigured,
} from "./supabase-browser";

const ProfileContext = createContext(null);

function getErrorMessage(error, fallback) {
  const message =
    error instanceof Error
      ? error.message
      : error && typeof error.message === "string"
        ? error.message
        : "";
  if (/column\s+profiles\.xp\s+does not exist|could not find[^.]*\bxp\b[^.]*profiles/i.test(message)) {
    return "Your Supabase profile database is missing XP support. Run supabase/migrations/20261101000000_add_episode_xp_leaderboard.sql in the Supabase SQL Editor.";
  }
  if (message) return message;
  return fallback;
}

async function hydrateProfileData(client, user) {
  const { data: cloudProgress, error: progressError } = await client
    .from("watch_progress")
    .select("media_id, progress")
    .eq("user_id", user.id);
  if (progressError) throw progressError;

  let progressRows = cloudProgress;
  if (progressRows.length === 0) {
    const cachedProgress = readStoredWatchProgress(user.id);
    const guestProgress = readStoredWatchProgress();
    const progressToMigrate = cachedProgress.length
      ? cachedProgress
      : guestProgress;

    if (progressToMigrate.length > 0) {
      const { error } = await client.from("watch_progress").upsert(
        progressToMigrate.map((entry) => ({
          user_id: user.id,
          media_id: entry.media_id,
          progress: entry.progress,
        })),
        { onConflict: "user_id,media_id" }
      );
      if (error) throw error;
      progressRows = progressToMigrate;
    }
  }

  replaceCachedWatchProgress(progressRows, user.id);

  const { data: cloudList, error: listError } = await client
    .from("user_lists")
    .select("items")
    .eq("user_id", user.id)
    .maybeSingle();
  if (listError) throw listError;

  let items = cloudList?.items;
  if (!cloudList) {
    const cachedItems = readMyList(user.id);
    const guestItems = readMyList();
    items = cachedItems.length ? cachedItems : guestItems;

    const { error } = await client.from("user_lists").upsert(
      { user_id: user.id, items },
      { onConflict: "user_id" }
    );
    if (error) throw error;
  }

  if (!Array.isArray(items)) {
    throw new Error("The saved profile list has an invalid format.");
  }
  writeMyList(items, user.id, { dispatch: false });
}

export function ProfileProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(isSupabaseConfigured());
  const [authError, setAuthError] = useState("");
  const [syncError, setSyncError] = useState("");
  const [supabase, setSupabase] = useState(null);
  const supabaseRef = useRef(null);
  const activeUserId = useRef(undefined);
  const sessionRequest = useRef(0);
  const currentUser = useRef(null);
  const currentProfile = useRef(null);
  const isLoading = useRef(isSupabaseConfigured());

  const applySession = useCallback(
    async (session) => {
      const nextUser = session?.user || null;
      const nextUserId = nextUser?.id || null;
      if (activeUserId.current === nextUserId) return;

      activeUserId.current = nextUserId;
      const request = ++sessionRequest.current;
      currentUser.current = nextUser;
      currentProfile.current = null;
      setProfile(null);
      isLoading.current = Boolean(nextUser);
      setUser(nextUser);
      setAuthError("");
      setSyncError("");
      setLoading(Boolean(nextUser));

      if (!nextUser) {
        isLoading.current = false;
        return;
      }

      try {
        await hydrateProfileData(supabaseRef.current, nextUser);
        const { data, error } = await supabaseRef.current
          .from("profiles")
          .select("username, avatar_url, xp, is_admin")
          .eq("user_id", nextUser.id)
          .maybeSingle();
        if (error) throw error;
        if (request === sessionRequest.current) {
          currentProfile.current = data;
          setProfile(data);
        }
      } catch (error) {
        if (request === sessionRequest.current) {
          setSyncError(
            `Could not load profile data: ${getErrorMessage(error, "Unknown error.")}`
          );
        }
      } finally {
        if (request === sessionRequest.current) {
          isLoading.current = false;
          setLoading(false);
        }
      }
    },
    []
  );

  useEffect(() => {
    const client = getSupabaseBrowserClient();
    supabaseRef.current = client;
    if (!client) {
      return undefined;
    }

    let mounted = true;
    Promise.resolve().then(() => {
      if (mounted) setSupabase(client);
    });
    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((event, session) => {
      if (event === "INITIAL_SESSION") return;
      window.setTimeout(() => {
        if (mounted) void applySession(session);
      }, 0);
    });

    client.auth
      .getSession()
      .then(({ data, error }) => {
        if (!mounted) return;
        if (error) throw error;
        return applySession(data.session);
      })
      .catch((error) => {
        if (!mounted) return;
        setAuthError(
          `Could not check your sign-in status: ${getErrorMessage(error, "Unknown error.")}`
        );
        isLoading.current = false;
        setLoading(false);
      });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [applySession]);

  useEffect(() => {
    if (!supabase) return undefined;

    const saveProgress = async (event) => {
      const { userId, showId, progress } = event.detail || {};
      const signedInUser = currentUser.current;
      if (
        isLoading.current ||
        !signedInUser ||
        userId !== signedInUser.id ||
        !showId ||
        !progress
      ) {
        return;
      }

      try {
        const { error } = await supabase.from("watch_progress").upsert(
          {
            user_id: signedInUser.id,
            media_id: showId,
            progress,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "user_id,media_id" }
        );
        if (error) throw error;
        setSyncError("");
      } catch (error) {
        setSyncError(
          `Could not sync watch progress: ${getErrorMessage(error, "Unknown error.")}`
        );
      }
    };

    const saveList = async (event) => {
      const { userId, items } = event.detail || {};
      const signedInUser = currentUser.current;
      if (
        isLoading.current ||
        !signedInUser ||
        userId !== signedInUser.id ||
        !Array.isArray(items)
      ) {
        return;
      }

      try {
        const { error } = await supabase.from("user_lists").upsert(
          {
            user_id: signedInUser.id,
            items,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "user_id" }
        );
        if (error) throw error;
        setSyncError("");
      } catch (error) {
        setSyncError(
          `Could not sync My List: ${getErrorMessage(error, "Unknown error.")}`
        );
      }
    };

    window.addEventListener(WATCH_PROGRESS_EVENT, saveProgress);
    window.addEventListener(MY_LIST_UPDATED_EVENT, saveList);
    return () => {
      window.removeEventListener(WATCH_PROGRESS_EVENT, saveProgress);
      window.removeEventListener(MY_LIST_UPDATED_EVENT, saveList);
    };
  }, [supabase]);

  const signInWithGoogle = useCallback(async () => {
    if (!supabase) {
      throw new Error("Sign-in is unavailable until Supabase is configured.");
    }

    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/profile` },
    });
    if (error) throw error;
  }, [supabase]);

  const signInWithEmail = useCallback(
    async (email, password) => {
      if (!supabase) {
        throw new Error("Sign-in is unavailable until Supabase is configured.");
      }

      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) throw error;
    },
    [supabase]
  );

  const signUpWithEmail = useCallback(
    async (email, password) => {
      if (!supabase) {
        throw new Error("Sign-up is unavailable until Supabase is configured.");
      }

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/profile`,
        },
      });
      if (error) throw error;
      return { needsEmailConfirmation: !data.session };
    },
    [supabase]
  );

  const signOut = useCallback(async () => {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  }, [supabase]);

  const saveProfile = useCallback(
    async (username, avatarFile) => {
      const signedInUser = currentUser.current;
      if (!supabase || !signedInUser) {
        throw new Error("Sign in before editing your profile.");
      }

      let avatarUrl = currentProfile.current?.avatar_url || null;
      if (avatarFile) {
        const { error: uploadError } = await supabase.storage
          .from("avatars")
          .upload(`${signedInUser.id}/avatar`, avatarFile, {
            cacheControl: "3600",
            contentType: avatarFile.type,
            upsert: true,
          });
        if (uploadError?.code === "BucketNotFound") {
          throw new Error(
            "The avatars bucket is missing. Run supabase/migrations/20261018000000_create_user_profiles.sql in the Supabase SQL Editor for this project."
          );
        }
        if (uploadError) throw uploadError;
        avatarUrl = supabase.storage
          .from("avatars")
          .getPublicUrl(`${signedInUser.id}/avatar`).data.publicUrl
          .concat(`?v=${Date.now()}`);
      }

      const { data, error } = await supabase
        .from("profiles")
        .upsert(
          {
            user_id: signedInUser.id,
            username: username.trim(),
            avatar_url: avatarUrl,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "user_id" }
        )
        .select("username, avatar_url, xp, is_admin")
        .single();
      if (error?.code === "23505") {
        throw new Error("That username is already taken.");
      }
      if (error) {
        throw new Error(getErrorMessage(error, "Could not save your profile."));
      }

      currentProfile.current = data;
      setProfile(data);
      return data;
    },
    [supabase]
  );

  const claimEpisodeXp = useCallback(
    async (showId, season, episode) => {
      const signedInUser = currentUser.current;
      if (!supabase || !signedInUser) {
        throw new Error("Sign in to earn XP for completed episodes.");
      }

      const { data, error } = await supabase.rpc("claim_episode_xp", {
        p_media_id: String(showId),
        p_season_number: Number(season),
        p_episode_number: Number(episode),
      });
      if (error) throw error;

      const result = Array.isArray(data) ? data[0] : data;
      if (
        !result ||
        typeof result.awarded !== "boolean" ||
        !Number.isInteger(Number(result.total_xp))
      ) {
        throw new Error("The XP service returned an invalid response.");
      }

      const { data: updatedProfile, error: profileError } = await supabase
        .from("profiles")
        .select("username, avatar_url, xp, is_admin")
        .eq("user_id", signedInUser.id)
        .single();
      if (profileError) {
        throw new Error(
          getErrorMessage(profileError, "Could not refresh your profile.")
        );
      }

      currentProfile.current = updatedProfile;
      setProfile(updatedProfile);
      setSyncError("");
      return {
        awarded: result.awarded,
        totalXp: Number(result.total_xp),
      };
    },
    [supabase]
  );

  const value = useMemo(
    () => ({
      user,
      profile,
      loading,
      authError,
      syncError,
      setAuthError,
      isConfigured: isSupabaseConfigured(),
      signInWithGoogle,
      signInWithEmail,
      signUpWithEmail,
      signOut,
      saveProfile,
      claimEpisodeXp,
    }),
    [
      authError,
      loading,
      profile,
      signInWithEmail,
      signInWithGoogle,
      signOut,
      signUpWithEmail,
      saveProfile,
      syncError,
      user,
      claimEpisodeXp,
    ]
  );

  return (
    <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>
  );
}

export function useProfile() {
  const context = useContext(ProfileContext);
  if (!context) {
    throw new Error("useProfile must be used within a ProfileProvider.");
  }
  return context;
}
