import Link from "next/link";
import { notFound } from "next/navigation";
import { getAniListMediaById } from "@/lib/anilist-catalog";
import ServerPlayer from "../../../tv/ServerPlayer";

export default async function AniListAnimeWatch({ params, searchParams }) {
  const { id } = await params;
  const media = await getAniListMediaById(id);
  if (!media || media.isAdult || media.format === "MOVIE") notFound();

  const episodeCount = Number(media.episodes);
  const hasEpisodes = Number.isSafeInteger(episodeCount) && episodeCount > 0;
  const requestedEpisode = Number((await searchParams)?.e);
  const episode =
    hasEpisodes &&
    Number.isSafeInteger(requestedEpisode) &&
    requestedEpisode >= 1 &&
    requestedEpisode <= episodeCount
      ? requestedEpisode
      : 1;
  const title =
    media.title.english || media.title.romaji || media.title.native || "Anime";

  return (
    <main className="watch-shell">
      <div className="watch-navigation">
        <Link href={`/anime/anilist/${media.id}`} className="back-link">
          ← Back to anime details
        </Link>
      </div>
      <header className="watch-heading">
        <span className="section-eyebrow">
          ANIME SERIES{hasEpisodes ? ` · EPISODE ${episode}` : ""}
        </span>
        <h1>{title}</h1>
      </header>

      {hasEpisodes ? (
        <div className="watch-layout">
          <div className="watch-playback">
            <ServerPlayer
              showId={`anilist-${media.id}`}
              season="1"
              episode={episode}
              animeId={{ anilistId: media.id, malId: media.idMal }}
              claimXp={false}
            />
          </div>
          <aside className="episode-sidebar" aria-label="Episode list">
            <div className="episode-sidebar-toolbar">
              <span className="episode-sidebar-count">
                Episode {episode} of {episodeCount}
              </span>
            </div>
            <div className="episode-list">
              {Array.from({ length: episodeCount }, (_, index) => {
                const episodeNumber = index + 1;
                const isActive = episodeNumber === episode;
                return (
                  <Link
                    key={episodeNumber}
                    href={`/anime/watch/${media.id}?e=${episodeNumber}`}
                    aria-current={isActive ? "page" : undefined}
                    className={`episode-row${isActive ? " episode-row-active" : ""}`}
                  >
                    <span className="episode-row-image">
                      <span className="episode-row-placeholder" aria-hidden="true">
                        {episodeNumber}
                      </span>
                    </span>
                    <span className="episode-row-copy">
                      <span className="episode-row-heading">
                        <span className="episode-row-number">
                          Episode {episodeNumber}
                        </span>
                        {isActive && (
                          <span className="episode-row-playing">Now playing</span>
                        )}
                      </span>
                    </span>
                  </Link>
                );
              })}
            </div>
          </aside>
        </div>
      ) : (
        <p className="episode-empty">Episode information is not available yet.</p>
      )}
    </main>
  );
}
