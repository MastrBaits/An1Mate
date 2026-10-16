import axios from "axios";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isAnime } from "@/lib/tmdb";
import { findAniListIdForSeason } from "@/lib/anilist";
import EpisodePicker from "../EpisodePicker";
import ServerPlayer from "../ServerPlayer";

export default async function WatchTV({ params, searchParams }) {
  const { id } = await params;
  const sp = await searchParams;
  const season = sp?.s || "1";
  const episode = sp?.e || "1";
  const key = process.env.NEXT_PUBLIC_TMDB_API_KEY;

  const { data: show } = await axios.get(
    `https://api.themoviedb.org/3/tv/${id}?api_key=${key}`
  );
  if (!isAnime(show)) notFound();

  const seasons = (show.seasons || []).filter((x) => x.season_number > 0);
  const thisSeason = seasons.find((x) => String(x.season_number) === String(season));
  const epTotal = thisSeason?.episode_count || 10;
  let animeId = null;
  let animeLookupError = null;
  try {
    animeId = await findAniListIdForSeason({
      titles: [show.name, show.original_name],
      season,
      seasonYear: thisSeason?.air_date
        ? Number(thisSeason.air_date.slice(0, 4))
        : null,
    });
  } catch (error) {
    animeLookupError =
      error instanceof Error
        ? error.message
        : "Could not look up this anime's audio options.";
  }

  return (
    <main className="watch-shell">
      <Link href={`/anime/tv/${id}`} className="back-link">← Back to anime details</Link>

      <header className="watch-heading">
        <span className="section-eyebrow">ANIME SERIES · S{season} E{episode}</span>
        <h1>{show.name}</h1>
        {show.overview && <p>{show.overview}</p>}
      </header>

      <EpisodePicker
        showId={id}
        seasons={seasons}
        season={season}
        episode={episode}
        episodeCount={epTotal}
        resume={!sp?.s && !sp?.e}
      />

      <ServerPlayer
        showId={id}
        season={season}
        episode={episode}
        animeId={animeId}
        animeLookupError={animeLookupError}
      />
    </main>
  );
}