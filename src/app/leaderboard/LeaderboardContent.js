"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useProfile } from "../ProfileProvider";
import {
  getSupabaseBrowserClient,
  isSupabaseConfigured,
} from "../supabase-browser";
import { getLevelProgress } from "../xp";

const SUPABASE_CONFIGURED = isSupabaseConfigured();

export default function LeaderboardContent() {
  const { profile, user } = useProfile();
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState("");
  const [adminMessage, setAdminMessage] = useState("");
  useEffect(() => {
    if (!SUPABASE_CONFIGURED) return undefined;
    const client = getSupabaseBrowserClient();
    if (!client) return undefined;

    let active = true;
    client
      .from("leaderboard")
      .select("user_id, username, avatar_url, xp")
      .gt("xp", 0)
      .order("xp", { ascending: false })
      .order("username", { ascending: true })
      .limit(100)
      .then(({ data, error: queryError }) => {
        if (!active) return;
        if (queryError) {
          console.error("Could not load the XP leaderboard.", queryError);
          setError("Could not load the leaderboard. Please try again later.");
          return;
        }
        setEntries(data || []);
      })
      .catch((queryError) => {
        if (!active) return;
        console.error("Could not load the XP leaderboard.", queryError);
        setError("Could not load the leaderboard. Please try again later.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  async function deletePlayer(entry) {
    if (!window.confirm(`Delete ${entry.username} and all of their saved data?`)) {
      return;
    }

    const client = getSupabaseBrowserClient();
    if (!client) return;

    setDeletingId(entry.user_id);
    setAdminMessage("");
    try {
      const { data: sessionData, error: sessionError } =
        await client.auth.getSession();
      if (sessionError) throw sessionError;
      const accessToken = sessionData.session?.access_token;
      if (!accessToken) throw new Error("Sign in before deleting players.");

      const response = await fetch("/api/admin/delete-player", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ userId: entry.user_id }),
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error || "Could not delete the player.");
      }

      setEntries((current) =>
        current.filter((currentEntry) => currentEntry.user_id !== entry.user_id)
      );
      setAdminMessage(`${entry.username} was deleted.`);
    } catch (deleteError) {
      setAdminMessage(
        deleteError instanceof Error
          ? deleteError.message
          : "Could not delete the player."
      );
    } finally {
      setDeletingId("");
    }
  }

  return (
    <>
      <header className="leaderboard-heading">
        <span className="section-eyebrow">AN1MATE COMMUNITY</span>
        <h1>XP Leaderboard</h1>
        <p>Watch episodes, earn experience, and climb the rankings.</p>
        <Link className="leaderboard-help-link" href="/profile">
          View your profile and XP <span aria-hidden="true">→</span>
        </Link>
      </header>

      <section className="leaderboard-panel" aria-label="Top anime watchers">
        {!SUPABASE_CONFIGURED ? (
          <p className="leaderboard-error" role="alert">
            The leaderboard is unavailable until Supabase is configured.
          </p>
        ) : loading ? (
          <p className="leaderboard-message" role="status">Loading leaderboard…</p>
        ) : error ? (
          <p className="leaderboard-error" role="alert">{error}</p>
        ) : entries.length === 0 ? (
          <p className="leaderboard-message">
            No XP earned yet. Finish an episode and claim your first reward!
          </p>
        ) : (
          <>
          {profile?.is_admin && adminMessage && (
            <p className="leaderboard-message" role="status">{adminMessage}</p>
          )}
          <ol className="leaderboard-list">
            {entries.map((entry, index) => {
              const { level } = getLevelProgress(entry.xp);
              return (
                <li
                  className={`leaderboard-entry${entry.username === profile?.username ? " leaderboard-entry-current" : ""}`}
                  key={entry.username}
                >
                  <span className="leaderboard-rank" aria-label={`Rank ${index + 1}`}>
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span
                    className="leaderboard-avatar"
                    aria-hidden="true"
                    style={entry.avatar_url
                      ? { backgroundImage: `url("${entry.avatar_url}")` }
                      : undefined}
                  >
                    {!entry.avatar_url && entry.username.charAt(0).toUpperCase()}
                  </span>
                  <span className="leaderboard-user">
                    <strong>{entry.username}</strong>
                    {entry.username === profile?.username && <span>You</span>}
                  </span>
                  <span className="leaderboard-level">Level {level}</span>
                  <strong className="leaderboard-xp">{Number(entry.xp).toLocaleString()} XP</strong>
                  {profile?.is_admin && entry.user_id !== user?.id && (
                    <button
                      type="button"
                      className="leaderboard-delete"
                      disabled={deletingId === entry.user_id}
                      onClick={() => deletePlayer(entry)}
                    >
                      {deletingId === entry.user_id ? "Deleting..." : "Delete"}
                    </button>
                  )}
                </li>
              );
            })}
          </ol>
          </>
        )}
      </section>
    </>
  );
}
