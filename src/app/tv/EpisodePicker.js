"use client";

import Image from "next/image";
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
  episodeDetails,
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
  const [sortNewest, setSortNewest] = useState(false);
  const [hideWatched, setHideWatched] = useState(false);
  const watchedEpisodes = (progress.watched[String(currentSeason)] || []).filter(
    (watchedEpisode) => episodeNumbers.includes(watchedEpisode)
  );
  const visibleEpisodes = (sortNewest ? [...episodeNumbers].reverse() : episodeNumbers)
    .filter((episodeNumber) =>
      !hideWatched || !watchedEpisodes.includes(episodeNumber)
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
    <aside className="episode-sidebar" aria-label="Episode list">
      <div className="episode-sidebar-toolbar">
        <label className="visually-hidden" htmlFor={`episode-season-${showId}`}>
          Select season
        </label>
        <select
          id={`episode-season-${showId}`}
          className="episode-toolbar-select episode-season-select"
          value={currentSeason}
          onChange={(event) =>
            router.push(`/tv/${showId}?s=${event.target.value}&e=1`)
          }
        >
          {seasons.map((seasonOption) => {
            const seasonNumber = seasonOption.season_number;
            return (
              <option key={seasonNumber} value={seasonNumber}>
                Season {seasonNumber} · {seasonOption.episode_count || 0} episodes
              </option>
            );
          })}
        </select>
        <button
          className="episode-toolbar-button"
          type="button"
          aria-label={`Sort episodes ${sortNewest ? "oldest first" : "newest first"}`}
          onClick={() => setSortNewest((isNewest) => !isNewest)}
        >
          <span aria-hidden="true">{sortNewest ? "↑" : "↓"}</span>
          {sortNewest ? "Newest" : "Oldest"}
        </button>
        <button
          className={`episode-toolbar-button${hideWatched ? " episode-toolbar-button-active" : ""}`}
          type="button"
          aria-pressed={hideWatched}
          onClick={() => setHideWatched((hidden) => !hidden)}
        >
          {hideWatched ? "Show watched" : "Hide watched"}
        </button>
        <span className="episode-sidebar-count">
          {watchedCount}/{episodeCount} watched
        </span>
      </div>
      <div className="episode-list" aria-live="polite">
        {episodeCount > 0
          ? visibleEpisodes.map(
              (episodeNumber) => {
                const isActive = episodeNumber === currentEpisode;
                const isWatched = watchedEpisodes.includes(episodeNumber);
                const details = episodeDetails.find(
                  (item) => Number(item.episode_number) === episodeNumber
                );
                const still = details?.still_path
                  ? `https://image.tmdb.org/t/p/w300${details.still_path}`
                  : null;

                return (
                  <Link
                    key={episodeNumber}
                    href={`/tv/${showId}?s=${season}&e=${episodeNumber}`}
                    aria-current={isActive ? "page" : undefined}
                    aria-label={`Episode ${episodeNumber}${isWatched ? ", watched" : ""}${isActive ? ", current episode" : ""}`}
                    className={`episode-row${isActive ? " episode-row-active" : ""}${isWatched ? " episode-row-watched" : ""}`}
                  >
                    <span className="episode-row-image">
                      {still ? (
                        <Image
                          src={still}
                          alt=""
                          width={300}
                          height={169}
                          sizes="(max-width: 600px) 38vw, 220px"
                          unoptimized
                        />
                      ) : (
                        <span className="episode-row-placeholder" aria-hidden="true">
                          {episodeNumber}
                        </span>
                      )}
                      {isWatched && (
                        <span className="episode-watched-check" aria-label="Watched">
                          ✓
                        </span>
                      )}
                    </span>
                    <span className="episode-row-copy">
                      <span className="episode-row-heading">
                        <span className="episode-row-number">
                          Episode {episodeNumber}
                        </span>
                        {isActive && (
                          <span className="episode-row-playing">Now playing</span>
                        )}
                      </span>
                      <span className="episode-row-title">
                        {details?.name || `Episode ${episodeNumber}`}
                      </span>
                      {details?.overview && (
                        <span className="episode-row-overview">
                          {details.overview}
                        </span>
                      )}
                    </span>
                  </Link>
                );
              }
          )
          : (
            <p className="episode-empty">
              No episodes have been released for this season yet.
            </p>
          )}
        {episodeCount > 0 && visibleEpisodes.length === 0 && (
          <p className="episode-empty">No unwatched episodes in this season.</p>
        )}
      </div>
      {saveError && <p className="episode-progress-error" role="alert">{saveError}</p>}
    </aside>
  );
}
