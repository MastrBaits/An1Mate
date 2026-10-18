"use client";

import Link from "next/link";
import { useProfile } from "./ProfileProvider";

export default function ProfileMenu() {
  const { user, profile, loading, syncError } = useProfile();
  const username = profile?.username;

  return (
    <div className="profile-menu">
      <Link
        className="topbar-link profile-menu-link"
        href="/profile"
        title={username || user?.email || undefined}
      >
        {loading ? (
          "Loading…"
        ) : user ? (
          <>
            <span
              className="profile-menu-avatar"
              aria-hidden="true"
              style={{
                backgroundImage: profile?.avatar_url
                  ? `url("${profile.avatar_url}")`
                  : undefined,
              }}
            >
              {!profile?.avatar_url && (username?.charAt(0).toUpperCase() || "P")}
            </span>
            <span className="profile-menu-username">{username || "Profile"}</span>
          </>
        ) : (
          "Sign in"
        )}
      </Link>
      {syncError && (
        <span className="profile-sync-error" role="status">
          {syncError}
        </span>
      )}
    </div>
  );
}
