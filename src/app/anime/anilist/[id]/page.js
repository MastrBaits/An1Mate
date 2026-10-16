import axios from "axios";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAniListMediaById } from "@/lib/anilist-catalog";
import { isAnime } from "@/lib/tmdb";

const SEASON_WATCH_LISTINGS = {
  195604: { id: 73223, season: 2 },
};

function normalizeTitle(title) {
  return (title || "")
    .normalize("NFKD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, "");
}

function cleanDescription(description) {
  return (description || "")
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

async function findTmdbMatch(media) {
  const key = process.env.NEXT_PUBLIC_TMDB_API_KEY;
  if (!key) return null;
  const isMovie = media.format === "MOVIE";
  const endpoint = isMovie ? "movie" : "tv";
  const searchTitles = [
    media.title.english,
    media.title.romaji,
    media.title.native,
  ].filter(Boolean);
  const queries = await Promise.all(
    [...new Set(searchTitles)].map((query) =>
      axios.get(`https://api.themoviedb.org/3/search/${endpoint}`, {
        params: {
          api_key: key,
          query,
          include_adult: false,
        },
      })
    )
  );
  const expectedTitles = new Set(searchTitles.map(normalizeTitle));
  const results = queries.flatMap((response) => response.data.results || []);
  const match = results.find((item) => {
    const itemTitles = isMovie
      ? [item.title, item.original_title]
      : [item.name, item.original_name];
    return (
      isAnime(item) &&
      itemTitles.some((title) => expectedTitles.has(normalizeTitle(title)))
    );
  });

  return match ? { id: match.id, isMovie } : null;
}

export async function generateMetadata({ params }) {
  const { id } = await params;
  const media = await getAniListMediaById(id);
  if (!media || media.isAdult) return { title: "Anime not found" };
  const title =
    media.title.english || media.title.romaji || media.title.native;
  return {
    title,
    description: cleanDescription(media.description) || `Anime details for ${title}.`,
  };
}

export default async function AniListAnimeInfo({ params }) {
  const { id } = await params;
  const media = await getAniListMediaById(id);
  if (!media || media.isAdult) notFound();

  const title =
    media.title.english || media.title.romaji || media.title.native || "Anime";
  const isSeries = media.format !== "MOVIE";
  const poster = media.coverImage.extraLarge || media.coverImage.large;
  const rating = Number(media.averageScore) / 10;
  const tmdbMatch = await findTmdbMatch(media);
  const seasonWatchListing = SEASON_WATCH_LISTINGS[media.id];
  const watchHref = tmdbMatch
    ? `/${tmdbMatch.isMovie ? "movie" : "tv"}/${tmdbMatch.id}`
    : seasonWatchListing
      ? `/tv/${seasonWatchListing.id}?s=${seasonWatchListing.season}`
      : null;

  return (
    <main className="info-shell">
      <div className="info-content">
        <Link href="/anime?source=anilist" className="back-link">
          ← Back to anime
        </Link>

        <section className="info-hero">
          {poster && (
            <div className="info-poster">
              <Image
                src={poster}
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
            <div className="info-facts" aria-label="Anime details">
              {media.seasonYear && <span>{media.seasonYear}</span>}
              {rating > 0 && (
                <span className="info-rating">
                  <span aria-hidden="true">★</span> {rating.toFixed(1)} / 10
                </span>
              )}
              <span>{media.format.replaceAll("_", " ")}</span>
              {isSeries && media.episodes > 0 && (
                <span>
                  {media.episodes} {media.episodes === 1 ? "episode" : "episodes"}
                </span>
              )}
              {!isSeries && media.duration > 0 && <span>{media.duration} min</span>}
            </div>
            {media.genres.length > 0 && (
              <ul className="info-genres" aria-label="Genres">
                {media.genres.map((genre) => <li key={genre}>{genre}</li>)}
              </ul>
            )}
            {watchHref ? (
              <>
                <Link className="button-primary info-watch-button" href={watchHref}>
                  <span aria-hidden="true">▶</span>
                  {isSeries ? "Start watching" : "Watch movie"}
                </Link>
                <p className="info-watch-hint">
                  {isSeries
                    ? "Your last episode will resume automatically."
                    : "Choose a streaming server on the next screen."}
                </p>
              </>
            ) : (
              <p className="info-watch-hint">
                This title is in the expanded anime catalog, but no matching watch listing was found yet.
              </p>
            )}
          </div>
        </section>

        <section className="info-section">
          <span className="section-eyebrow">THE STORY</span>
          <h2>About {title}</h2>
          <p className="info-overview">
            {cleanDescription(media.description) || "No description is available for this title yet."}
          </p>
        </section>
      </div>
    </main>
  );
}
