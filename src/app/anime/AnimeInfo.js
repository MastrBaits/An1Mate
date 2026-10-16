import Image from "next/image";
import Link from "next/link";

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

export default function AnimeInfo({ media, animeMetadata, kind }) {
  const isSeries = kind === "tv";
  const tmdbTitle = isSeries ? media.name : media.title;
  const title =
    animeMetadata?.title?.english ||
    animeMetadata?.title?.romaji ||
    animeMetadata?.title?.native ||
    tmdbTitle;
  const year =
    animeMetadata?.seasonYear ||
    (isSeries ? media.first_air_date : media.release_date)?.slice(0, 4);
  const tmdbEpisodeCount = Number(media.number_of_episodes) || null;
  const episodeCount = animeMetadata?.episodes || tmdbEpisodeCount;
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
  const backdrop = media.backdrop_path
    ? `https://image.tmdb.org/t/p/w1280${media.backdrop_path}`
    : null;
  const watchHref = isSeries ? `/tv/${media.id}` : `/movie/${media.id}`;

  return (
    <main className="info-shell">
      <div
        className="info-backdrop"
        style={backdrop ? { "--info-backdrop": `url("${backdrop}")` } : undefined}
        aria-hidden="true"
      />
      <div className="info-content">
        <Link href="/" className="back-link">← Back to anime</Link>

        <section className="info-hero">
          {media.poster_path && (
            <div className="info-poster">
              <Image
                src={`https://image.tmdb.org/t/p/w500${media.poster_path}`}
                alt={`${title} poster`}
                width={500}
                height={750}
                sizes="(max-width: 640px) 45vw, 300px"
                unoptimized
                priority
              />
            </div>
          )}

          <div className="info-summary">
            <span className="section-eyebrow">
              {isSeries ? "ANIME SERIES" : "ANIME FILM"}
            </span>
            <h1>{title}</h1>
            {!animeMetadata?.description && media.tagline && (
              <p className="info-tagline">{media.tagline}</p>
            )}

            <div className="info-facts" aria-label="Anime details">
              {year && <span>{year}</span>}
              {rating > 0 && (
                <span className="info-rating">
                  <span aria-hidden="true">★</span> {rating.toFixed(1)} / 10
                </span>
              )}
              {isSeries ? (
                <>
                  {animeMetadata?.format && (
                    <span>{animeMetadata.format.replaceAll("_", " ")}</span>
                  )}
                  {episodeCount && (
                    <span>{episodeCount} {episodeCount === 1 ? "episode" : "episodes"}</span>
                  )}
                </>
              ) : (
                runtime > 0 && <span>{formatRuntime(runtime)}</span>
              )}
            </div>

            {genres.length > 0 && (
              <ul className="info-genres" aria-label="Genres">
                {genres.map((genre) => <li key={genre.id}>{genre.name}</li>)}
              </ul>
            )}

            <Link className="button-primary info-watch-button" href={watchHref}>
              <span aria-hidden="true">▶</span>
              {isSeries ? "Start watching" : "Watch movie"}
            </Link>
            <p className="info-watch-hint">
              {isSeries
                ? "Your last episode will resume automatically."
                : "Choose a streaming server on the next screen."}
            </p>
          </div>
        </section>

        <section className="info-section">
          <span className="section-eyebrow">THE STORY</span>
          <h2>About {title}</h2>
          <p className="info-overview">
            {description || "No description is available for this title yet."}
          </p>
        </section>
      </div>
    </main>
  );
}
