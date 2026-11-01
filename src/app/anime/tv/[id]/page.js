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

export default async function AnimeSeriesInfo({ params }) {
  const { id } = await params;
  const { media } = await getAnimeDetails(id, "tv");
  if (!isAnime(media)) notFound();

  const firstSeason = (media.seasons || []).find(
    (season) => season.season_number > 0
  );
  let episodeDetails = [];
  if (firstSeason) {
    try {
      const { data } = await axios.get(
        `https://api.themoviedb.org/3/tv/${encodeURIComponent(id)}/season/${firstSeason.season_number}`,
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
      episodeCount={episodeDetails.length || undefined}
      seasonNumber={firstSeason?.season_number || 1}
    />
  );
}
