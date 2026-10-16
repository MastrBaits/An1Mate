import { notFound } from "next/navigation";
import { getAnimeDetails } from "@/lib/anime-details";
import { findAniListDetails } from "@/lib/anilist";
import { isAnime } from "@/lib/tmdb";
import AnimeInfo from "../../AnimeInfo";

export async function generateMetadata({ params }) {
  const { id } = await params;
  const { media } = await getAnimeDetails(id, "movie");
  return {
    title: media.title,
    description: media.overview || `Anime film details for ${media.title}.`,
  };
}

export default async function AnimeMovieInfo({ params }) {
  const { id } = await params;
  const { media } = await getAnimeDetails(id, "movie");
  if (!isAnime(media)) notFound();

  let animeMetadata = null;
  try {
    animeMetadata = await findAniListDetails(
      [media.title, media.original_title],
      "movie"
    );
  } catch (error) {
    console.error(`Could not load AniList details for movie ${id}.`, error);
  }

  return (
    <AnimeInfo
      media={media}
      animeMetadata={animeMetadata}
      kind="movie"
    />
  );
}
