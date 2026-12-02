"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";

export default function EpisodeGallery({
  showId,
  seasonNumber,
  seasonOptions = [],
  seasonHref,
  episodes,
  episodeCount,
  episodeWatchHref,
}) {
  const [query, setQuery] = useState("");
  const [newestFirst, setNewestFirst] = useState(false);
  const visibleEpisodes = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return [...episodes]
      .filter((episode) =>
        `${episode.name || ""} ${episode.episode_number || ""}`
          .toLowerCase()
          .includes(normalizedQuery)
      )
      .sort((a, b) =>
        newestFirst
          ? b.episode_number - a.episode_number
          : a.episode_number - b.episode_number
      );
  }, [episodes, newestFirst, query]);

  return (
    <section className="info-episodes" id="episodes" aria-labelledby="episodes-title">
      <div className="info-episodes-heading">
        <div>
          <span className="section-eyebrow">SEASON {seasonNumber}</span>
          <h2 id="episodes-title">Episodes</h2>
          {seasonOptions.length > 1 && (
            <nav className="info-season-switcher" aria-label="Select season">
              {seasonOptions.map((season) => (
                <Link
                  key={season.season_number}
                  href={`${seasonHref}?season=${season.season_number}`}
                  aria-current={
                    season.season_number === seasonNumber ? "page" : undefined
                  }
                  className={`info-season-link${
                    season.season_number === seasonNumber
                      ? " info-season-link-active"
                      : ""
                  }`}
                >
                  Season {season.season_number}
                </Link>
              ))}
            </nav>
          )}
        </div>
        <span className="info-episode-count">
          {episodeCount || episodes.length} episodes
        </span>
      </div>
      <div className="info-episode-toolbar">
        <label className="visually-hidden" htmlFor={`episode-search-${showId}`}>
          Search episodes
        </label>
        <input
          id={`episode-search-${showId}`}
          className="info-episode-search"
          type="search"
          placeholder="Search episodes"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <button
          className="info-episode-sort"
          type="button"
          onClick={() => setNewestFirst((current) => !current)}
        >
          {newestFirst ? "Newest first" : "Oldest first"}
        </button>
      </div>
      {visibleEpisodes.length > 0 ? (
        <div className="info-episode-grid">
          {visibleEpisodes.map((episode) => {
            const still = episode.still_path
              ? `https://image.tmdb.org/t/p/w500${episode.still_path}`
              : null;
            const episodeNumber = Number(episode.episode_number);

            return (
              <Link
                className="info-episode-card"
                href={
                  episodeWatchHref
                    ? `${episodeWatchHref}?e=${episodeNumber}`
                    : `/tv/${showId}?s=${seasonNumber}&e=${episodeNumber}`
                }
                key={episode.id || `${seasonNumber}-${episodeNumber}`}
              >
                <span className="info-episode-image">
                  {still ? (
                    <Image
                      src={still}
                      alt=""
                      width={500}
                      height={281}
                      sizes="(max-width: 700px) 100vw, (max-width: 1100px) 50vw, 35vw"
                      unoptimized
                    />
                  ) : (
                    <span aria-hidden="true">{episodeNumber}</span>
                  )}
                  <span className="info-episode-number">
                    Episode {episodeNumber}
                  </span>
                </span>
                <span className="info-episode-copy">
                  <strong>{episode.name || `Episode ${episodeNumber}`}</strong>
                  {episode.overview && <span>{episode.overview}</span>}
                </span>
                {episode.air_date && (
                  <time className="info-episode-date" dateTime={episode.air_date}>
                    {episode.air_date}
                  </time>
                )}
              </Link>
            );
          })}
        </div>
      ) : (
        <p className="info-episodes-empty">
          {episodes.length
            ? "No episodes match your search."
            : "Episode information is not available yet."}
        </p>
      )}
    </section>
  );
}
