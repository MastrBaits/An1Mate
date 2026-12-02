import axios from "axios";
import { notFound } from "next/navigation";
import { getAnimeDetails } from "@/lib/anime-details";
import { getAniListMediaById } from "@/lib/anilist-catalog";
import { isAnime } from "@/lib/tmdb";
import AnimeInfo from "../../AnimeInfo";

const SEASON_WATCH_LISTINGS = {
  195604: { id: 73223, season: 2, displayTitle: "Black Clover" },
};

function getDisplayTitle(media) {
  return (
    SEASON_WATCH_LISTINGS[media.id]?.displayTitle ||
    media.title.english ||
    media.title.romaji ||
    media.title.native ||
    "Anime"
  );
}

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
  const title = getDisplayTitle(media);
  return {
    title,
    description: cleanDescription(media.description) || `Anime details for ${title}.`,
  };
}

export default async function AniListAnimeInfo({ params, searchParams }) {
  const { id } = await params;
  const query = await searchParams;
  const animeMetadata = await getAniListMediaById(id);
  if (!animeMetadata || animeMetadata.isAdult) notFound();

  const title = getDisplayTitle(animeMetadata);
  const isSeries = animeMetadata.format !== "MOVIE";
  const kind = isSeries ? "tv" : "movie";
  const poster =
    animeMetadata.coverImage.extraLarge || animeMetadata.coverImage.large;
  const seasonWatchListing = SEASON_WATCH_LISTINGS[animeMetadata.id];
  let tmdbMatch = seasonWatchListing
    ? { id: seasonWatchListing.id, isMovie: false }
    : null;

  if (!tmdbMatch) {
    try {
      tmdbMatch = await findTmdbMatch(animeMetadata);
    } catch (error) {
      console.error(`Could not find a watch listing for AniList title ${id}.`, error);
    }
  }

  let media;
  if (tmdbMatch) {
    try {
      ({ media } = await getAnimeDetails(
        tmdbMatch.id,
        tmdbMatch.isMovie ? "movie" : "tv"
      ));
    } catch (error) {
      console.error(`Could not load TMDB details for AniList title ${id}.`, error);
      tmdbMatch = null;
    }
  }

  if (!media) {
    media = {
      id: `anilist-${animeMetadata.id}`,
      name: title,
      title,
      original_name: title,
      original_title: title,
      first_air_date: animeMetadata.seasonYear
        ? `${animeMetadata.seasonYear}-01-01`
        : null,
      release_date: animeMetadata.seasonYear
        ? `${animeMetadata.seasonYear}-01-01`
        : null,
      number_of_episodes: animeMetadata.episodes,
      vote_average: Number(animeMetadata.averageScore) / 10,
      overview: animeMetadata.description,
      genres: animeMetadata.genres.map((name) => ({ id: name, name })),
      runtime: animeMetadata.duration,
      posterUrl: poster,
    };
  }

  const seasonOptions =
    tmdbMatch && !tmdbMatch.isMovie
      ? (media.seasons || []).filter((season) => season.season_number > 0)
      : [];
  const defaultSeasonNumber =
    seasonWatchListing?.season || seasonOptions[0]?.season_number || 1;
  const requestedSeasonNumber =
    typeof query?.season === "string" ? Number(query.season) : null;
  const seasonNumber = seasonOptions.some(
    (season) => season.season_number === requestedSeasonNumber
  )
    ? requestedSeasonNumber
    : defaultSeasonNumber;
  let episodeDetails = [];
  let watchHref = tmdbMatch
    ? `/${tmdbMatch.isMovie ? "movie" : "tv"}/${tmdbMatch.id}`
    : isSeries
      ? `/anime/watch/${animeMetadata.id}`
      : null;

  if (tmdbMatch && !tmdbMatch.isMovie) {
    watchHref = `/tv/${tmdbMatch.id}?s=${seasonNumber}`;
    try {
      const { data } = await axios.get(
        `https://api.themoviedb.org/3/tv/${encodeURIComponent(tmdbMatch.id)}/season/${seasonNumber}`,
        { params: { api_key: process.env.NEXT_PUBLIC_TMDB_API_KEY } }
      );
      episodeDetails = Array.isArray(data.episodes) ? data.episodes : [];
    } catch (error) {
      console.error(
        `Could not load episodes for AniList title ${id}, season ${seasonNumber}.`,
        error
      );
    }
  }

  if (
    isSeries &&
    !tmdbMatch &&
    Number.isSafeInteger(animeMetadata.episodes) &&
    animeMetadata.episodes > 0
  ) {
    episodeDetails = Array.from(
      { length: animeMetadata.episodes },
      (_, index) => ({ episode_number: index + 1 })
    );
  }

  return (
    <AnimeInfo
      media={media}
      animeMetadata={animeMetadata}
      displayTitle={title}
      kind={kind}
      episodeDetails={episodeDetails}
      episodeCount={episodeDetails.length || undefined}
      seasonNumber={seasonNumber || 1}
      seasonOptions={seasonOptions}
      seasonHref={`/anime/anilist/${animeMetadata.id}`}
      watchHref={watchHref}
      episodeWatchHref={
        isSeries && !tmdbMatch ? `/anime/watch/${animeMetadata.id}` : undefined
      }
      backHref="/anime?source=anilist"
      listItemId={`anilist-${animeMetadata.id}`}
    />
  );
}
