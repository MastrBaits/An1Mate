"use client";

import Link from "next/link";
import { useProfile } from "./ProfileProvider";

export default function ProfileMenu() {
  const { user, loading, syncError } = useProfile();

  return (
    <div className="profile-menu">
      <Link
        className="topbar-link profile-menu-link"
        href="/profile"
        title={user?.email || undefined}
      >
        {loading ? "Loading…" : user ? "Profile" : "Sign in"}
      </Link>
      {syncError && (
        <span className="profile-sync-error" role="status">
          {syncError}
        </span>
      )}
    </div>
  );
}
