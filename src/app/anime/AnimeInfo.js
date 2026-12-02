import Image from "next/image";
import Link from "next/link";
import AddToMyListButton from "../AddToMyListButton";
import AnimeComments from "./AnimeComments";
import EpisodeGallery from "./EpisodeGallery";

function formatRuntime(minutes) {
  if (!minutes) return null;
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return hours ? `${hours}h ${remainingMinutes}m` : `${minutes}m`;
}

function cleanDescription(description) {
  if (!description) return null;

  return description
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n\n")
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\s*\(Source:\s*[^)]*\)\s*$/i, "")
    .trim();
}

export default function AnimeInfo({
  media,
  animeMetadata,
  displayTitle,
  kind,
  episodeDetails = [],
  episodeCount: episodeCountOverride,
  seasonOptions = [],
  seasonHref,
  episodeWatchHref,
  seasonNumber = 1,
  watchHref: watchHrefOverride,
  backHref = "/",
  listItemId,
}) {
  const isSeries = kind === "tv";
  const tmdbTitle = isSeries ? media.name : media.title;
  const title =
    displayTitle ||
    animeMetadata?.title?.english ||
    animeMetadata?.title?.romaji ||
    animeMetadata?.title?.native ||
    tmdbTitle;
  const year =
    animeMetadata?.seasonYear ||
    (isSeries ? media.first_air_date : media.release_date)?.slice(0, 4);
  const tmdbEpisodeCount = Number(media.number_of_episodes) || null;
  const episodeCount =
    animeMetadata?.episodes ||
    Number(episodeCountOverride) ||
    tmdbEpisodeCount;
  const description = cleanDescription(
    animeMetadata?.description || media.overview
  );
  const rating =
    animeMetadata?.averageScore != null
      ? animeMetadata.averageScore / 10
      : Number(media.vote_average);
  const runtime = animeMetadata?.duration || media.runtime;
  const genres = animeMetadata?.genres?.length
    ? animeMetadata.genres.map((name) => ({ id: name, name }))
    : media.genres || [];
  const backdrop =
    media.backdropUrl ||
    (media.backdrop_path
      ? `https://image.tmdb.org/t/p/w1280${media.backdrop_path}`
      : null);
  const watchHref =
    watchHrefOverride === undefined
      ? isSeries
        ? `/tv/${media.id}`
        : `/movie/${media.id}`
      : watchHrefOverride;
  const poster =
    media.posterUrl ||
    (media.poster_path
      ? `https://image.tmdb.org/t/p/w500${media.poster_path}`
      : null);
  const tmdbId = String(media.id);
  const commentAnimeId = /^\d{1,20}$/.test(tmdbId)
    ? `tmdb:${kind}:${tmdbId}`
    : `anilist:${animeMetadata.id}`;

  return (
    <main className="info-shell">
      <div
        className="info-backdrop"
        style={backdrop ? { "--info-backdrop": `url("${backdrop}")` } : undefined}
        aria-hidden="true"
      />
      <div className="info-content">
        <section className="info-hero">
          <aside className="info-sidebar">
            {poster && (
              <div className="info-poster">
                <Image
                  src={poster}
                  alt={`${title} poster`}
                  width={500}
                  height={750}
                  sizes="(max-width: 700px) 34vw, 220px"
                  unoptimized
                  priority
                />
              </div>
            )}
            <dl className="info-side-facts">
              <div><dt>Format</dt><dd>{isSeries ? animeMetadata?.format?.replaceAll("_", " ") || "TV" : "Movie"}</dd></div>
              {episodeCount && isSeries && <div><dt>Episodes</dt><dd>{episodeCount}</dd></div>}
              {year && <div><dt>Year</dt><dd>{year}</dd></div>}
              {media.first_air_date && isSeries && <div><dt>First aired</dt><dd>{media.first_air_date}</dd></div>}
              {media.status && isSeries && <div><dt>Status</dt><dd>{media.status}</dd></div>}
              {rating > 0 && <div><dt>Rating</dt><dd>★ {rating.toFixed(1)} / 10</dd></div>}
              {runtime > 0 && !isSeries && <div><dt>Runtime</dt><dd>{formatRuntime(runtime)}</dd></div>}
            </dl>
          </aside>

          <div className="info-main">
            <Link href={backHref} className="info-back-link" aria-label="Back to anime">←</Link>
            <div className="info-summary">
              <span className="section-eyebrow">{isSeries ? "ANIME SERIES" : "ANIME FILM"}</span>
              <h1>{title}</h1>
              {!animeMetadata?.description && media.tagline && (
                <p className="info-tagline">{media.tagline}</p>
              )}
              <div className="info-facts" aria-label="Anime details">
                {year && <span>{year}</span>}
                {episodeCount && isSeries && <span>{episodeCount} Episodes</span>}
                {rating > 0 && (
                  <span className="info-rating"><span aria-hidden="true">★</span> {rating.toFixed(1)}</span>
                )}
              </div>
              {genres.length > 0 && (
                <ul className="info-genres" aria-label="Genres">
                  {genres.map((genre) => <li key={genre.id}>{genre.name}</li>)}
                </ul>
              )}
              <div className="info-actions">
                {watchHref ? (
                  <Link className="button-primary info-watch-button" href={watchHref}>
                    <span aria-hidden="true">▶</span>{isSeries ? "Watch now" : "Watch movie"}
                  </Link>
                ) : (
                  <span className="info-watch-unavailable">
                    No matching watch listing is available yet.
                  </span>
                )}
                <span className="info-list-action">
                  <AddToMyListButton
                    item={{
                      id: listItemId || `tmdb-${kind}-${media.id}`,
                      title,
                      year,
                      format: isSeries ? "Series" : "Movie",
                      poster,
                      href: watchHref,
                    }}
                  />
                </span>
              </div>
              <p className="info-overview">
                {description || "No description is available for this title yet."}
              </p>
            </div>
            <nav className="info-tabs" aria-label="Anime information">
              {isSeries && <a className="info-tab-active" href="#episodes">Episodes</a>}
              <a href="#about">About</a>
            </nav>
            {isSeries && (
              <EpisodeGallery
                showId={media.id}
                seasonNumber={seasonNumber}
                seasonOptions={seasonOptions}
                seasonHref={seasonHref}
                episodes={episodeDetails}
                episodeCount={episodeCount}
                episodeWatchHref={episodeWatchHref}
              />
            )}
            <section className="info-section" id="about">
              <span className="section-eyebrow">THE STORY</span>
              <h2>About {title}</h2>
              <p className="info-overview">
                {description || "No description is available for this title yet."}
              </p>
            </section>
            <AnimeComments animeId={commentAnimeId} animeTitle={title} />
          </div>
        </section>
      </div>
    </main>
  );
}
