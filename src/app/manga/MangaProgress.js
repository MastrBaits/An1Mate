"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useProfile } from "../ProfileProvider";
import {
  readStoredWatchProgress,
  WATCH_PROGRESS_EVENT,
  writeWatchProgress,
} from "../watch-progress-storage";

function getProgressId(id) {
  return `manga:${id}`;
}

export function MangaProgressControl({ manga }) {
  const { user, loading } = useProfile();
  const userId = user?.id || null;
  const progressId = getProgressId(manga.id);
  const [chapter, setChapter] = useState("");
  const [savedChapter, setSavedChapter] = useState(null);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (loading) return undefined;
    const updateProgress = () => {
      try {
        const entry = readStoredWatchProgress(userId).find(
          (item) => item.media_id === progressId
        );
        const currentChapter = entry?.progress.chapter || null;
        setSavedChapter(currentChapter);
        setChapter(currentChapter ? String(currentChapter) : "");
      } catch (readError) {
        console.error("Could not load manga reading progress.", readError);
        setError("Could not load your saved chapter.");
      }
    };

    updateProgress();
    window.addEventListener(WATCH_PROGRESS_EVENT, updateProgress);
    window.addEventListener("storage", updateProgress);
    return () => {
      window.removeEventListener(WATCH_PROGRESS_EVENT, updateProgress);
      window.removeEventListener("storage", updateProgress);
    };
  }, [loading, progressId, userId]);

  function saveProgress(event) {
    event.preventDefault();
    const value = Number(chapter);
    if (!Number.isInteger(value) || value <= 0) {
      setError("Enter a chapter number greater than zero.");
      setSaved(false);
      return;
    }

    setError("");
    try {
      writeWatchProgress(
        progressId,
        {
          chapter: value,
          title: manga.title,
          poster: manga.poster || "",
        },
        userId
      );
      setSavedChapter(value);
      setSaved(true);
    } catch (writeError) {
      console.error("Could not save manga reading progress.", writeError);
      setError("Could not save your chapter. Check your browser storage settings.");
      setSaved(false);
    }
  }

  return (
    <form className="manga-progress-form" onSubmit={saveProgress}>
      <label htmlFor="manga-current-chapter">Last chapter read</label>
      <div className="manga-progress-controls">
        <input
          id="manga-current-chapter"
          type="number"
          min="1"
          max={manga.chapters || undefined}
          step="1"
          inputMode="numeric"
          value={chapter}
          onChange={(event) => {
            setChapter(event.target.value);
            setSaved(false);
            setError("");
          }}
          placeholder="Chapter number"
          disabled={loading}
        />
        <button type="submit" disabled={loading}>
          Save progress
        </button>
      </div>
      {savedChapter && (
        <p className="manga-progress-status">
          {saved ? "Progress saved" : `Saved at chapter ${savedChapter}`}
        </p>
      )}
      {error && <p className="manga-progress-error" role="alert">{error}</p>}
    </form>
  );
}

export default function MangaProgressShelf() {
  const { user, loading } = useProfile();
  const userId = user?.id || null;
  const [entries, setEntries] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    if (loading) return undefined;
    const updateEntries = () => {
      try {
        const mangaEntries = readStoredWatchProgress(userId)
          .filter(
            (entry) =>
              entry.media_id.startsWith("manga:") &&
              Number.isInteger(entry.progress.chapter) &&
              entry.progress.chapter > 0
          )
          .sort((a, b) =>
            (b.progress.updatedAt || "").localeCompare(a.progress.updatedAt || "")
          )
          .slice(0, 8);
        setEntries(mangaEntries);
        setError("");
      } catch (readError) {
        console.error("Could not load Continue Reading progress.", readError);
        setEntries([]);
        setError("Your reading progress could not be loaded.");
      }
    };

    updateEntries();
    window.addEventListener(WATCH_PROGRESS_EVENT, updateEntries);
    window.addEventListener("storage", updateEntries);
    return () => {
      window.removeEventListener(WATCH_PROGRESS_EVENT, updateEntries);
      window.removeEventListener("storage", updateEntries);
    };
  }, [loading, userId]);

  if (loading || (!entries.length && !error)) return null;

  return (
    <section className="manga-continue-section" aria-labelledby="manga-continue-title">
      <div className="section-heading">
        <div>
          <span className="section-eyebrow">PICK UP WHERE YOU LEFT OFF</span>
          <h2 id="manga-continue-title">Continue Reading</h2>
        </div>
      </div>
      {entries.length > 0 && (
        <div className="poster-grid manga-continue-grid">
          {entries.map(({ media_id: mediaId, progress }) => {
            const mangaId = mediaId.slice("manga:".length);
            return (
              <Link
                className="manga-continue-card"
                href={`/manga/${mangaId}`}
                key={mediaId}
                aria-label={`Continue ${progress.title || "manga"} from chapter ${progress.chapter}`}
              >
                {progress.poster ? (
                  <Image
                    src={progress.poster}
                    alt=""
                    width={342}
                    height={513}
                    sizes="(max-width: 640px) 42vw, 190px"
                    unoptimized
                  />
                ) : (
                  <span className="manga-continue-placeholder" aria-hidden="true">
                    {(progress.title || "M").slice(0, 1)}
                  </span>
                )}
                <span className="manga-continue-copy">
                  <strong>{progress.title || "Manga"}</strong>
                  <span>Continue from chapter {progress.chapter} →</span>
                </span>
              </Link>
            );
          })}
        </div>
      )}
      {error && <p className="manga-progress-error" role="status">{error}</p>}
    </section>
  );
}
