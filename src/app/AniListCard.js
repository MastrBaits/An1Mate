import Image from "next/image";
import Link from "next/link";

export default function AniListCard({ item }) {
  const animeTitle =
    item.title?.english || item.title?.romaji || item.title?.native || "Untitled anime";
  const title = item.displayTitle || animeTitle;
  const year = item.seasonYear || null;
  const rating = Number(item.averageScore) / 10;
  const isMovie = item.format === "MOVIE";
  const poster = item.coverImage?.large;

  return (
    <Link className="poster-card" href={`/anime/anilist/${item.id}`}>
      <div className="poster-art">
        {poster ? (
          <Image
            src={poster}
            alt={`${animeTitle} poster`}
            width={342}
            height={513}
            sizes="(max-width: 640px) 42vw, (max-width: 1000px) 22vw, 190px"
            unoptimized
          />
        ) : (
          <div className="anilist-poster-placeholder" aria-label={`${animeTitle} poster unavailable`}>
            {title.slice(0, 1)}
          </div>
        )}
        {rating > 0 && (
          <span className="poster-rating" aria-label={`Rated ${rating.toFixed(1)} out of 10`}>
            <span aria-hidden="true">★</span> {rating.toFixed(1)}
          </span>
        )}
        <span className="poster-play" aria-hidden="true">▶</span>
      </div>
      <div className="poster-title">{title}</div>
      <div className="poster-meta">
        <span>{year || "Anime"}</span>
        <span className="poster-meta-dot" aria-hidden="true">·</span>
        <span>{isMovie ? "Movie" : "Series"}</span>
      </div>
    </Link>
  );
}
