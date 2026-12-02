import axios from "axios";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { isAnime } from "@/lib/tmdb";
import { findAniListIdForSeason } from "@/lib/anilist";
import AnimeComments from "../../anime/AnimeComments";
import EpisodePicker from "../EpisodePicker";
import ServerPlayer from "../ServerPlayer";

export default async function WatchTV({ params, searchParams }) {
  const { id } = await params;
  const sp = await searchParams;
  const aniListId = /^anilist-(\d+)$/.exec(id)?.[1];
  if (aniListId) {
    const episode = typeof sp?.e === "string" ? sp.e : "1";
    redirect(`/anime/watch/${aniListId}?e=${encodeURIComponent(episode)}`);
  }

  const season = sp?.s || "1";
  const key = process.env.NEXT_PUBLIC_TMDB_API_KEY;

  const { data: show } = await axios.get(
    `https://api.themoviedb.org/3/tv/${id}?api_key=${key}`
  );
  if (!isAnime(show)) notFound();

  const seasons = (show.seasons || []).filter((x) => x.season_number > 0);
  const thisSeason = seasons.find((x) => String(x.season_number) === String(season));
  const tmdbEpisodeCount = Number(thisSeason?.episode_count);
  let releasedEpisodeNumbers = null;
  let seasonEpisodes = [];
  try {
    const { data: seasonDetails } = await axios.get(
      `https://api.themoviedb.org/3/tv/${id}/season/${season}?api_key=${key}`
    );
    const episodes = Array.isArray(seasonDetails.episodes)
      ? seasonDetails.episodes
      : [];
    seasonEpisodes = episodes;
    const datedEpisodes = episodes.filter((item) =>
      typeof item.air_date === "string" &&
      /^\d{4}-\d{2}-\d{2}$/.test(item.air_date) &&
      Number.isInteger(Number(item.episode_number)) &&
      Number(item.episode_number) > 0
    );
    if (datedEpisodes.length > 0) {
      const today = new Date().toISOString().slice(0, 10);
      releasedEpisodeNumbers = [...new Set(
        datedEpisodes
          .filter((item) => item.air_date <= today)
          .map((item) => Number(item.episode_number))
      )].sort((a, b) => a - b);
    }
  } catch (error) {
    console.error("Could not load the selected season's episodes from TMDB.", error);
  }
  const seasonEpisode = Number(sp?.e) || 1;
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
  const anilistEpisodeCount = Number(animeId?.episodeCount);
  const epTotal = releasedEpisodeNumbers?.length ??
    (Number.isInteger(anilistEpisodeCount) && anilistEpisodeCount > 0
      ? anilistEpisodeCount
      : Number.isInteger(tmdbEpisodeCount) && tmdbEpisodeCount > 0
        ? tmdbEpisodeCount
        : 10);
  const availableEpisodes = releasedEpisodeNumbers ??
    Array.from({ length: epTotal }, (_, index) => index + 1);
  const episode = availableEpisodes.length > 0
    ? availableEpisodes.includes(seasonEpisode)
      ? seasonEpisode
      : [...availableEpisodes].reverse().find((number) => number < seasonEpisode) ??
        availableEpisodes[0]
    : 0;

  return (
    <main className="watch-shell">
      <div className="watch-navigation">
        <Link href={`/anime/tv/${id}`} className="back-link">← Back to anime details</Link>
      </div>

      <header className="watch-heading">
        <span className="section-eyebrow">
          ANIME SERIES · S{season}{episode > 0 ? ` E${episode}` : ""}
        </span>
        <h1>{show.name}</h1>
      </header>

      <div className="watch-layout">
        <div className="watch-playback">
          {epTotal > 0 && (
            <ServerPlayer
              showId={id}
              season={season}
              episode={episode}
              animeId={animeId}
              animeLookupError={animeLookupError}
            />
          )}
        </div>
        <EpisodePicker
          showId={id}
          seasons={seasons}
          season={season}
          episode={episode}
          episodeCount={epTotal}
          episodeNumbers={availableEpisodes}
          episodeDetails={seasonEpisodes}
          resume={!sp?.s && !sp?.e}
        />
      </div>
      <AnimeComments animeId={`tmdb:tv:${id}`} animeTitle={show.name} />
    </main>
  );
}