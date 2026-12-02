"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { isAnime } from "@/lib/tmdb";
import { useProfile } from "./ProfileProvider";
import {
  readStoredWatchProgress,
  WATCH_PROGRESS_EVENT,
  writeWatchProgress,
} from "./watch-progress-storage";

export default function ContinueWatching() {
  const { user, loading } = useProfile();
  const userId = user?.id || null;
  const [progressState, setProgressState] = useState({
    userId: null,
    entries: [],
  });
  const [items, setItems] = useState([]);
  const [loadError, setLoadError] = useState("");
  const [removingMediaId, setRemovingMediaId] = useState(null);
  const progressEntries =
    progressState.userId === userId ? progressState.entries : [];
  const currentLoadError =
    progressState.userId === userId ? loadError : "";

  useEffect(() => {
    if (loading || !userId) return undefined;

    const refreshProgress = () => {
      try {
        const entries = readStoredWatchProgress(userId)
          .filter((entry) => entry.progress.last)
          .sort((a, b) =>
            (b.progress.updatedAt || "").localeCompare(a.progress.updatedAt || "")
          )
          .slice(0, 8);
        setProgressState({ userId, entries });
        setLoadError("");
      } catch (error) {
        console.error("Could not load Continue Watching progress.", error);
        setProgressState({ userId, entries: [] });
        setLoadError("Your watch progress could not be loaded.");
      }
    };

    refreshProgress();
    window.addEventListener(WATCH_PROGRESS_EVENT, refreshProgress);
    window.addEventListener("storage", refreshProgress);

    return () => {
      window.removeEventListener(WATCH_PROGRESS_EVENT, refreshProgress);
      window.removeEventListener("storage", refreshProgress);
    };
  }, [loading, userId]);

  useEffect(() => {
    if (
      !userId ||
      progressState.userId !== userId ||
      progressState.entries.length === 0
    ) {
      return undefined;
    }
    const entries = progressState.entries;

    const apiKey = process.env.NEXT_PUBLIC_TMDB_API_KEY;
    if (!apiKey) {
      console.error("Could not load Continue Watching titles: TMDB is not configured.");
      return undefined;
    }

    const controller = new AbortController();
    const loadTitles = async () => {
      const results = await Promise.all(
        entries.map(async (entry) => {
          if (!/^\d+$/.test(entry.media_id)) return null;

          try {
            const params = new URLSearchParams({ api_key: apiKey });
            const response = await fetch(
              `https://api.themoviedb.org/3/tv/${encodeURIComponent(entry.media_id)}?${params}`,
              { signal: controller.signal }
            );
            if (!response.ok) {
              throw new Error(`TMDB request failed with status ${response.status}.`);
            }

            const media = await response.json();
            if (!isAnime(media)) return null;
            return { ...entry, media };
          } catch (error) {
            if (error.name !== "AbortError") {
              console.error(
                `Could not load Continue Watching title ${entry.media_id}.`,
                error
              );
            }
            return null;
          }
        })
      );

      if (!controller.signal.aborted) {
        const loadedItems = results.filter(Boolean);
        setItems(loadedItems);
        setLoadError(
          loadedItems.length < entries.length
            ? "Some saved titles could not be loaded."
            : ""
        );
      }
    };

    void loadTitles();
    return () => controller.abort();
  }, [progressState, userId]);

  const visibleItems = items.filter((item) =>
    progressEntries.some((entry) => entry.media_id === item.media_id)
  );

  function removeItem(mediaId, progress) {
    setRemovingMediaId(mediaId);
    setLoadError("");
    try {
      writeWatchProgress(mediaId, { ...progress, last: null }, userId);
      setItems((currentItems) =>
        currentItems.filter((item) => item.media_id !== mediaId)
      );
    } catch {
      setLoadError("Could not remove this title. Check your browser storage settings.");
    } finally {
      setRemovingMediaId(null);
    }
  }

  if (loading || !userId || (!visibleItems.length && !currentLoadError)) return null;

  return (
    <section
      className="continue-watching-section"
      aria-labelledby="continue-watching-title"
    >
      <div className="continue-watching-heading">
        <h2 id="continue-watching-title">Continue Watching</h2>
      </div>
      {visibleItems.length > 0 && (
        <div className="continue-watching-row">
          {visibleItems.map(({ media_id: mediaId, progress, media }) => {
            const { season, episode } = progress.last;
            const image = media.backdrop_path || media.poster_path;
            const imageUrl = image
              ? `https://image.tmdb.org/t/p/w780${image}`
              : null;
            const href = `/tv/${mediaId}?s=${season}&e=${episode}`;

            return (
              <div className="continue-watching-card" key={mediaId}>
                <Link
                  className="continue-watching-link"
                  href={href}
                  aria-label={`Continue ${media.name}, season ${season}, episode ${episode}`}
                >
                  {imageUrl ? (
                    <Image
                      className="continue-watching-image"
                      src={imageUrl}
                      alt=""
                      width={780}
                      height={439}
                      sizes="(max-width: 700px) 85vw, 360px"
                      unoptimized
                    />
                  ) : (
                    <span className="continue-watching-placeholder" aria-hidden="true">
                      {media.name}
                    </span>
                  )}
                  <span className="continue-watching-copy">
                    <strong>{media.name}</strong>
                    <span>Episode {episode} · Season {season}</span>
                  </span>
                </Link>
                <button
                  className="poster-list-button continue-watching-remove-button"
                  type="button"
                  aria-label={`Remove ${media.name} from Continue Watching`}
                  disabled={removingMediaId === mediaId}
                  onClick={() => removeItem(mediaId, progress)}
                >
                  ×
                </button>
              </div>
            );
          })}
        </div>
      )}
      {currentLoadError && (
        <p className="continue-watching-error" role="status">{currentLoadError}</p>
      )}
    </section>
  );
}
