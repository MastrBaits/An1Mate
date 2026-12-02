import axios from "axios";
import { notFound } from "next/navigation";
import { getAnimeDetails } from "@/lib/anime-details";
import { findAniListDetails } from "@/lib/anilist";
import { isAnime } from "@/lib/tmdb";
import AnimeInfo from "../../AnimeInfo";

export async function generateMetadata({ params }) {
  const { id } = await params;
  const { media } = await getAnimeDetails(id, "tv");
  return {
    title: media.name,
    description: media.overview || `Anime series details for ${media.name}.`,
  };
}

export default async function AnimeSeriesInfo({ params, searchParams }) {
  const { id } = await params;
  const query = await searchParams;
  const { media } = await getAnimeDetails(id, "tv");
  if (!isAnime(media)) notFound();

  const seasons = (media.seasons || []).filter(
    (season) => season.season_number > 0
  );
  const requestedSeasonNumber =
    typeof query?.season === "string" ? Number(query.season) : null;
  const seasonNumber = seasons.some(
    (season) => season.season_number === requestedSeasonNumber
  )
    ? requestedSeasonNumber
    : seasons[0]?.season_number || 1;
  let episodeDetails = [];
  if (seasons.length > 0) {
    try {
      const { data } = await axios.get(
        `https://api.themoviedb.org/3/tv/${encodeURIComponent(id)}/season/${seasonNumber}`,
        { params: { api_key: process.env.NEXT_PUBLIC_TMDB_API_KEY } }
      );
      episodeDetails = Array.isArray(data.episodes) ? data.episodes : [];
    } catch (error) {
      console.error(`Could not load episodes for TV series ${id}.`, error);
    }
  }

  let animeMetadata = null;
  try {
    animeMetadata = await findAniListDetails(
      [media.name, media.original_name],
      "tv"
    );
  } catch (error) {
    console.error(`Could not load AniList details for TV series ${id}.`, error);
  }

  return (
    <AnimeInfo
      media={media}
      animeMetadata={animeMetadata}
      kind="tv"
      episodeDetails={episodeDetails}
      episodeCount={media.number_of_episodes || undefined}
      seasonNumber={seasonNumber}
      seasonOptions={seasons}
      seasonHref={`/anime/tv/${id}`}
      watchHref={`/tv/${id}?s=${seasonNumber}`}
    />
  );
}
