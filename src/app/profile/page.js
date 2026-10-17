"use client";

import Link from "next/link";
import { useState } from "react";
import ProfileMenu from "../ProfileMenu";
import { useProfile } from "../ProfileProvider";
import ThemeSettings from "../ThemeSettings";

export default function ProfilePage() {
  const {
    user,
    loading,
    authError,
    syncError,
    isConfigured,
    setAuthError,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    signOut,
  } = useProfile();
  const [mode, setMode] = useState("sign-in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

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
      setMessage("You have been signed out.");
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : "Could not sign out.");
    }
  }

  return (
    <main className="site-shell profile-shell">
      <header className="topbar">
        <Link className="brand" href="/">
          <span>An<span className="brand-one">1</span><span className="brand-accent">Mate</span></span>
        </Link>
        <div className="topbar-actions">
          <Link className="topbar-link" href="/">Home <span aria-hidden="true">→</span></Link>
          <ProfileMenu />
          <ThemeSettings />
        </div>
      </header>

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
