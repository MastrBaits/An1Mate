"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useProfile } from "../ProfileProvider";
import {
  getSupabaseBrowserClient,
  isSupabaseConfigured,
} from "../supabase-browser";
import { XP_PER_EPISODE } from "../xp";

const SUPABASE_CONFIGURED = isSupabaseConfigured();

export default function EpisodeXpClaim({ showId, season, episode }) {
  const { user, loading, claimEpisodeXp } = useProfile();
  const [status, setStatus] = useState("checking");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (loading || !user || !SUPABASE_CONFIGURED) return undefined;
    const client = getSupabaseBrowserClient();
    if (!client) return undefined;

    let active = true;
    client
      .from("episode_xp_awards")
      .select("xp_awarded")
      .eq("user_id", user.id)
      .eq("media_id", String(showId))
      .eq("season_number", Number(season))
      .eq("episode_number", Number(episode))
      .maybeSingle()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          console.error("Could not check the episode XP award.", error);
          setStatus("error");
          setMessage("Could not check whether XP was already claimed.");
          return;
        }
        setStatus(data ? "claimed" : "ready");
      })
      .catch((error) => {
        if (!active) return;
        console.error("Could not check the episode XP award.", error);
        setStatus("error");
        setMessage("Could not check whether XP was already claimed.");
      });

    return () => {
      active = false;
    };
  }, [episode, loading, season, showId, user]);

  async function handleClaim() {
    setBusy(true);
    setMessage("");
    try {
      const result = await claimEpisodeXp(showId, season, episode);
      setStatus("claimed");
      setMessage(
        result.awarded
          ? `+${XP_PER_EPISODE} XP earned!`
          : "You already earned XP for this episode."
      );
    } catch (error) {
      console.error("Could not claim episode XP.", error);
      setMessage(
        error instanceof Error ? error.message : "Could not claim episode XP."
      );
    } finally {
      setBusy(false);
    }
  }

  const visibleStatus =
    !loading && !user
      ? "signed-out"
      : !loading && user && !SUPABASE_CONFIGURED
        ? "error"
        : status;
  const visibleMessage =
    visibleStatus === "error" && !SUPABASE_CONFIGURED
      ? "XP claims are unavailable until Supabase is configured."
      : message;

  return (
    <div className="episode-xp-claim">
      {visibleStatus === "signed-out" ? (
        <p>
          <Link href="/profile">Sign in</Link> to earn XP for completed episodes.
        </p>
      ) : visibleStatus === "checking" || loading ? (
        <p role="status">Checking XP reward…</p>
      ) : visibleStatus === "claimed" ? (
        <p role="status">{visibleMessage || "XP earned for this episode."}</p>
      ) : (
        <>
          <button
            type="button"
            className="episode-xp-claim-button"
            onClick={handleClaim}
            disabled={busy || visibleStatus === "error"}
          >
            {busy
              ? "Claiming…"
              : `Finished this episode · Claim ${XP_PER_EPISODE} XP`}
          </button>
          {visibleStatus === "error" && (
            <p className="episode-xp-claim-error" role="alert">{visibleMessage}</p>
          )}
          {message && visibleStatus !== "error" && <p role="status">{message}</p>}
        </>
      )}
    </div>
  );
}
