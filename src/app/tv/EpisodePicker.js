"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useSyncExternalStore } from "react";

const PROGRESS_EVENT = "animate-watch-progress";

function getProgressSnapshot(key) {
  try {
    return window.localStorage.getItem(key) || "";
  } catch (error) {
    console.warn("Could not read saved anime progress.", error);
    return "";
  }
}

function parseProgress(raw) {
  if (!raw) return { last: null, watched: {} };

  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") {
      throw new Error("Saved anime progress has an invalid format.");
    }

    const lastSeason = Number(parsed.last?.season);
    const lastEpisode = Number(parsed.last?.episode);
    const watched = {};
    if (parsed.watched && typeof parsed.watched === "object") {
      for (const [season, episodes] of Object.entries(parsed.watched)) {
        const validEpisodes = Array.isArray(episodes)
          ? episodes.map(Number).filter((episode) => Number.isInteger(episode) && episode > 0)
          : [];
        watched[season] = [...new Set(validEpisodes)];
      }
    }

    return {
      last:
        Number.isInteger(lastSeason) &&
        lastSeason > 0 &&
        Number.isInteger(lastEpisode) &&
        lastEpisode > 0
          ? { season: lastSeason, episode: lastEpisode }
          : null,
      watched,
    };
  } catch (error) {
    console.warn("Could not parse saved anime progress.", error);
    return { last: null, watched: {} };
  }
}

function subscribeToProgress(key, callback) {
  const handleStorage = (event) => {
    if (!event.key || event.key === key) callback();
  };
  window.addEventListener("storage", handleStorage);
  window.addEventListener(PROGRESS_EVENT, callback);
  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(PROGRESS_EVENT, callback);
  };
}

function saveProgress(key, progress) {
  try {
    window.localStorage.setItem(key, JSON.stringify(progress));
    window.dispatchEvent(new Event(PROGRESS_EVENT));
  } catch (error) {
    console.error("Could not save anime watch progress.", error);
  }
}

export default function EpisodePicker({
  showId,
  seasons,
  season,
  episode,
  episodeCount,
  resume,
}) {
  const router = useRouter();
  const initialized = useRef(false);
  const storageKey = `animate:watch-progress:${showId}`;
  const currentSeason = Number(season);
  const currentEpisode = Number(episode);
  const rawProgress = useSyncExternalStore(
    (callback) => subscribeToProgress(storageKey, callback),
    () => getProgressSnapshot(storageKey),
    () => ""
  );
  const progress = parseProgress(rawProgress);
  const watchedEpisodes = progress.watched[String(currentSeason)] || [];

  useEffect(() => {
    const savedProgress = parseProgress(getProgressSnapshot(storageKey));
    if (!initialized.current) {
      initialized.current = true;
      if (
        resume &&
        savedProgress.last &&
        (savedProgress.last.season !== currentSeason ||
          savedProgress.last.episode !== currentEpisode)
      ) {
        router.replace(
          `/tv/${showId}?s=${savedProgress.last.season}&e=${savedProgress.last.episode}`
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
    if (!wasWatched || !lastMatches) saveProgress(storageKey, nextProgress);
  }, [
    currentEpisode,
    currentSeason,
    resume,
    router,
    showId,
    storageKey,
  ]);

  const watchedCount = watchedEpisodes.length;

  return (
    <details className="episode-picker">
      <summary>
        <span className="episode-summary-title">
          S{season} E{episode} · Episodes
        </span>
        <span className="episode-summary-count">
          {watchedCount}/{episodeCount} watched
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
        {Array.from({ length: episodeCount }, (_, index) => index + 1).map(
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
        )}
      </div>
    </details>
  );
}
