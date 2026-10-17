"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useProfile } from "../ProfileProvider";
import {
  getWatchProgressSnapshot,
  getWatchProgressStorageKey,
  parseProgress,
  subscribeToWatchProgress,
  writeWatchProgress,
} from "../watch-progress-storage";

export default function EpisodePicker({
  showId,
  seasons,
  season,
  episode,
  episodeCount,
  episodeNumbers,
  resume,
}) {
  const router = useRouter();
  const initialized = useRef(false);
  const { user, loading: profileLoading } = useProfile();
  const [saveError, setSaveError] = useState("");
  const userId = user?.id || null;
  const storageKey = getWatchProgressStorageKey(
    profileLoading ? "loading" : userId,
    showId
  );
  const currentSeason = Number(season);
  const currentEpisode = Number(episode);
  const rawProgress = useSyncExternalStore(
    (callback) => subscribeToWatchProgress(storageKey, callback),
    () => getWatchProgressSnapshot(storageKey),
    () => ""
  );
  const progress = parseProgress(rawProgress);
  const watchedEpisodes = (progress.watched[String(currentSeason)] || []).filter(
    (watchedEpisode) => episodeNumbers.includes(watchedEpisode)
  );

  useEffect(() => {
    if (profileLoading || episodeCount < 1) return;

    const savedProgress = parseProgress(getWatchProgressSnapshot(storageKey));
    if (!initialized.current) {
      initialized.current = true;
      if (
        resume &&
        savedProgress.last &&
        (savedProgress.last.season !== currentSeason ||
          Math.min(savedProgress.last.episode, episodeCount) !== currentEpisode)
      ) {
        router.replace(
          `/tv/${showId}?s=${savedProgress.last.season}&e=${Math.min(savedProgress.last.episode, episodeCount)}`
        );
        return;
      }
    }

    const watchedForSeason = new Set(
      savedProgress.watched[String(currentSeason)] || []
    );
    const wasWatched = watchedForSeason.has(currentEpisode);
    watchedForSeason.add(currentEpisode);
    const nextProgress = {
      last: { season: currentSeason, episode: currentEpisode },
      watched: {
        ...savedProgress.watched,
        [String(currentSeason)]: [...watchedForSeason].sort((a, b) => a - b),
      },
    };
    const lastMatches =
      savedProgress.last?.season === currentSeason &&
      savedProgress.last?.episode === currentEpisode;
    if (!wasWatched || !lastMatches) {
      try {
        writeWatchProgress(showId, nextProgress, userId);
      } catch {
        window.setTimeout(
          () => setSaveError("Could not save watch progress in this browser."),
          0
        );
      }
    }
  }, [
    currentEpisode,
    currentSeason,
    episodeCount,
    episodeNumbers,
    profileLoading,
    resume,
    router,
    showId,
    storageKey,
    userId,
  ]);

  const watchedCount = watchedEpisodes.length;

  return (
    <details className="episode-picker">
      <summary>
        <span className="episode-summary-title">
          S{season}{episode > 0 ? ` E${episode}` : ""} · Episodes
        </span>
        <span className="episode-summary-count">
          {episodeCount > 0
            ? `${watchedCount}/${episodeCount} watched`
            : "No episodes released"}
        </span>
      </summary>
      <div className="season-selector">
        <span className="picker-section-label">Season</span>
        <div className="season-options">
          {seasons.map((seasonOption) => {
            const seasonNumber = seasonOption.season_number;
            const isActive = String(seasonNumber) === String(season);

            return (
              <Link
                key={seasonNumber}
                href={`/tv/${showId}?s=${seasonNumber}&e=1`}
                aria-current={isActive ? "page" : undefined}
                className={`episode-chip season-chip${isActive ? " episode-chip-active" : ""}`}
              >
                S{seasonNumber}
              </Link>
            );
          })}
        </div>
      </div>
      <div className="episode-list">
        {episodeCount > 0
          ? episodeNumbers.map(
              (episodeNumber) => {
                const isActive = episodeNumber === currentEpisode;
                const isWatched = watchedEpisodes.includes(episodeNumber);

                return (
                  <Link
                    key={episodeNumber}
                    href={`/tv/${showId}?s=${season}&e=${episodeNumber}`}
                    aria-current={isActive ? "page" : undefined}
                    aria-label={`Episode ${episodeNumber}${isWatched ? ", watched" : ""}${isActive ? ", current episode" : ""}`}
                    className={`episode-chip${isActive ? " episode-chip-active" : ""}${isWatched ? " episode-chip-watched" : ""}`}
                  >
                    E{episodeNumber}
                    {isWatched && <span aria-hidden="true">✓</span>}
                  </Link>
                );
              }
          )
          : (
            <p className="episode-empty">
              No episodes have been released for this season yet.
            </p>
          )}
      </div>
      {saveError && <p className="episode-progress-error" role="alert">{saveError}</p>}
    </details>
  );
}
