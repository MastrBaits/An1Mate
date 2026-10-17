import axios from "axios";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isAnime } from "@/lib/tmdb";
import { findAniListIdForMovie } from "@/lib/anilist";
import ServerPlayer from "./ServerPlayer";
import ProfileMenu from "../../ProfileMenu";

export default async function WatchMovie({ params }) {
  const { id } = await params;
  const key = process.env.NEXT_PUBLIC_TMDB_API_KEY;

  const { data: movie } = await axios.get(
    `https://api.themoviedb.org/3/movie/${id}?api_key=${key}`
  );
  if (!isAnime(movie)) notFound();

  let animeId = null;
  let animeLookupError = null;
  try {
    animeId = await findAniListIdForMovie([
      movie.title,
      movie.original_title,
    ]);
  } catch (error) {
    animeLookupError =
      error instanceof Error
        ? error.message
        : "Could not look up this anime's audio options.";
  }

  return (
    <main className="watch-shell">
      <div className="watch-navigation">
      <Link href={`/anime/movie/${id}`} className="back-link">← Back to anime details</Link>
        <ProfileMenu />
      </div>

      <header className="watch-heading">
        <span className="section-eyebrow">ANIME FILM</span>
        <h1>{movie.title}</h1>
        {movie.overview && <p>{movie.overview}</p>}
      </header>

      <ServerPlayer
        movieId={id}
        animeId={animeId}
        animeLookupError={animeLookupError}
      />
    </main>
  );
}