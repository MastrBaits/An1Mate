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
    />
  );
}
