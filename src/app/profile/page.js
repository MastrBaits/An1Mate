"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useProfile } from "../ProfileProvider";
import { getLevelProgress } from "../xp";

function getSuggestedUsername(user, profile) {
  if (!user) return "";

  const suggestion =
    profile?.username ||
    user.user_metadata?.user_name ||
    user.user_metadata?.full_name ||
    user.email?.split("@")[0] ||
    "";
  const normalizedSuggestion = (typeof suggestion === "string" ? suggestion : "")
    .replace(/[^A-Za-z0-9_]/g, "_")
    .slice(0, 24);
  return normalizedSuggestion.length >= 3
    ? normalizedSuggestion
    : `user_${user.id.slice(0, 8)}`;
}

function getErrorMessage(error, fallback) {
  if (error instanceof Error) return error.message;
  if (error && typeof error.message === "string") return error.message;
  return fallback;
}

export default function ProfilePage() {
  const {
    user,
    profile,
    loading,
    authError,
    syncError,
    isConfigured,
    setAuthError,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    signOut,
    saveProfile,
  } = useProfile();
  const [mode, setMode] = useState("sign-in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [profileBusy, setProfileBusy] = useState(false);
  const [usernameDraft, setUsernameDraft] = useState(null);
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState("");
  const suggestedUsername = getSuggestedUsername(user, profile);
  const username =
    usernameDraft && usernameDraft.userId === user?.id
      ? usernameDraft.value
      : suggestedUsername;
  const xpProgress = getLevelProgress(profile?.xp);

  useEffect(
    () => () => {
      if (avatarPreview.startsWith("blob:")) {
        URL.revokeObjectURL(avatarPreview);
      }
    },
    [avatarPreview]
  );

  async function handleEmailSubmit(event) {
    event.preventDefault();
    setAuthError("");
    setMessage("");
    setBusy(true);

    try {
      if (mode === "sign-up") {
        const result = await signUpWithEmail(email, password);
        setMessage(
          result.needsEmailConfirmation
            ? "Check your email to confirm your account, then sign in."
            : "Your account is ready. Your watch progress will now save to this profile."
        );
      } else {
        await signInWithEmail(email, password);
        setMessage("You are signed in. Your watch data is syncing to this profile.");
      }
    } catch (error) {
      setAuthError(
        error instanceof Error ? error.message : "Could not complete sign-in."
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleGoogleSignIn() {
    setAuthError("");
    setMessage("");
    setBusy(true);

    try {
      await signInWithGoogle();
      setBusy(false);
    } catch (error) {
      setAuthError(
        error instanceof Error ? error.message : "Could not sign in with Google."
      );
      setBusy(false);
    }
  }

  async function handleSignOut() {
    setAuthError("");
    try {
      await signOut();
      setUsernameDraft(null);
      setAvatarFile(null);
      setAvatarPreview("");
      setMessage("You have been signed out.");
    } catch (error) {
      setAuthError(getErrorMessage(error, "Could not sign out."));
    }
  }

  async function handleProfileSubmit(event) {
    event.preventDefault();
    setAuthError("");
    setMessage("");
    setProfileBusy(true);

    try {
      await saveProfile(username, avatarFile);
      setAvatarFile(null);
      setAvatarPreview("");
      setMessage("Your profile has been saved.");
    } catch (error) {
      setAuthError(getErrorMessage(error, "Could not save your profile."));
    } finally {
      setProfileBusy(false);
    }
  }

  function handleAvatarChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
    if (!allowedTypes.includes(file.type)) {
      setAuthError("Choose a JPG, PNG, WebP, or GIF image.");
      setAvatarFile(null);
      setAvatarPreview("");
      event.target.value = "";
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setAuthError("Your profile picture must be 5 MB or smaller.");
      setAvatarFile(null);
      setAvatarPreview("");
      event.target.value = "";
      return;
    }

    setAuthError("");
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
    event.target.value = "";
  }

  return (
    <main className={`site-shell profile-shell${user ? " profile-shell-member" : " profile-shell-auth"}`}>
      {!user && (
        <aside className="profile-welcome" aria-label="An1Mate account benefits">
          <Link className="profile-welcome-brand" href="/">
            <span className="profile-welcome-mark" aria-hidden="true">A</span>
            <span>An1Mate</span>
          </Link>
          <div className="profile-welcome-copy">
            <span className="profile-welcome-eyebrow">YOUR ANIME, IN SYNC</span>
            <h2>Every story, right where you left it.</h2>
            <p>One account keeps your anime journey moving, wherever you watch.</p>
          </div>
          <ul className="profile-benefits">
            <li><span aria-hidden="true">01</span> Pick up where you left off</li>
            <li><span aria-hidden="true">02</span> Keep your watchlist close</li>
            <li><span aria-hidden="true">03</span> Your progress, across devices</li>
          </ul>
          <div className="profile-welcome-foot">
            <span className="profile-welcome-pulse" aria-hidden="true" />
            YOUR NEXT EPISODE IS WAITING
          </div>
        </aside>
      )}
      <section className="profile-panel" aria-labelledby="profile-heading">
        <span className="section-eyebrow">YOUR AN1MATE ACCOUNT</span>
        <h1 id="profile-heading">
          {user ? "Your profile" : mode === "sign-up" ? "Create your profile" : "Sign in"}
        </h1>
        <p className="profile-intro">
          Save watched episodes and My List to your profile and pick up where
          you left off on another device.
        </p>

        {loading ? (
          <p className="profile-message" role="status">Loading your profile…</p>
        ) : user ? (
          <div className="profile-signed-in">
            <p className="profile-email">{user.email}</p>
            <p>Your watched episodes and saved list are linked to this account.</p>
            {syncError && <p className="profile-error" role="alert">{syncError}</p>}
            <section className="profile-xp-card" aria-labelledby="profile-xp-title">
              <div className="profile-xp-heading">
                <div>
                  <span className="section-eyebrow">WATCH · EARN · LEVEL UP</span>
                  <h2 id="profile-xp-title">Level {xpProgress.level}</h2>
                </div>
                <strong>{(Number(profile?.xp) || 0).toLocaleString()} XP</strong>
              </div>
              <div
                className="profile-xp-progress"
                role="progressbar"
                aria-label={`Progress to level ${xpProgress.level + 1}`}
                aria-valuemin={0}
                aria-valuemax={xpProgress.xpForNextLevel}
                aria-valuenow={xpProgress.currentLevelXp}
              >
                <span style={{ width: `${xpProgress.progressPercent}%` }} />
              </div>
              <p>
                {xpProgress.currentLevelXp.toLocaleString()} / {xpProgress.xpForNextLevel.toLocaleString()} XP to Level {xpProgress.level + 1}
              </p>
              <Link href="/leaderboard">View leaderboard <span aria-hidden="true">→</span></Link>
            </section>
            <form className="profile-form profile-edit-form" onSubmit={handleProfileSubmit}>
              <label htmlFor="profile-username">Username</label>
              <input
                id="profile-username"
                type="text"
                autoComplete="username"
                minLength={3}
                maxLength={24}
                pattern="[A-Za-z0-9_]{3,24}"
                title="Use 3–24 letters, numbers, or underscores."
                value={username}
                onChange={(event) =>
                  setUsernameDraft({ userId: user.id, value: event.target.value })
                }
                required
              />
              <p className="profile-field-hint">
                Use 3–24 letters, numbers, or underscores. Usernames are unique.
              </p>
              <label htmlFor="profile-avatar">Profile picture</label>
              <div className="profile-avatar-editor">
                <span
                  className="profile-avatar profile-avatar-large"
                  role="img"
                  aria-label="Profile picture preview"
                  style={{
                    backgroundImage: avatarPreview || profile?.avatar_url
                      ? `url("${avatarPreview || profile.avatar_url}")`
                      : undefined,
                  }}
                >
                  {!avatarPreview && !profile?.avatar_url &&
                    (username.trim().charAt(0).toUpperCase() || "?")}
                </span>
                <input
                  id="profile-avatar"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handleAvatarChange}
                />
              </div>
              <p className="profile-field-hint">JPG, PNG, WebP, or GIF. Maximum 5 MB.</p>
              <button
                className="profile-primary-button"
                type="submit"
                disabled={profileBusy || username.trim().length < 3}
              >
                {profileBusy ? "Saving…" : "Save profile"}
              </button>
            </form>
            <button
              className="profile-primary-button"
              type="button"
              onClick={handleSignOut}
            >
              Sign out
            </button>
          </div>
        ) : (
          <>
            {!isConfigured && (
              <p className="profile-setup-notice" role="status">
                Sign-in needs Supabase configuration. Add the project URL and
                public anon key to your environment, then enable Google in
                Supabase Auth to use Google login.
              </p>
            )}
            <button
              className="profile-google-button"
              type="button"
              onClick={handleGoogleSignIn}
              disabled={!isConfigured || busy}
            >
              <span aria-hidden="true">G</span>
              Continue with Google
            </button>

            <div className="profile-divider"><span>or use email</span></div>
            <form className="profile-form" onSubmit={handleEmailSubmit}>
              <label htmlFor="profile-email">Email address</label>
              <input
                id="profile-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
              <label htmlFor="profile-password">Password</label>
              <input
                id="profile-password"
                type="password"
                autoComplete={mode === "sign-up" ? "new-password" : "current-password"}
                minLength={8}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />
              <button
                className="profile-primary-button"
                type="submit"
                disabled={!isConfigured || busy}
              >
                {busy
                  ? "Please wait…"
                  : mode === "sign-up"
                    ? "Create account"
                    : "Sign in with email"}
              </button>
            </form>
            <button
              className="profile-mode-button"
              type="button"
              onClick={() => {
                setMode(mode === "sign-up" ? "sign-in" : "sign-up");
                setAuthError("");
                setMessage("");
              }}
            >
              {mode === "sign-up"
                ? "Already have an account? Sign in"
                : "New here? Create an account"}
            </button>
          </>
        )}

        {(authError || message) && (
          <p className={authError ? "profile-error" : "profile-message"} role="status">
            {authError || message}
          </p>
        )}
      </section>
    </main>
  );
}
