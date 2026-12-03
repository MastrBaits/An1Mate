import Link from "next/link";
import AddToMyListButton from "./AddToMyListButton";
import PosterImage from "./PosterImage";

export default function AniListCard({ item }) {
  const animeTitle =
    item.title?.english || item.title?.romaji || item.title?.native || "Untitled anime";
  const title = item.displayTitle || animeTitle;
  const year = item.seasonYear || null;
  const rating = Number(item.averageScore) / 10;
  const isMovie = item.format === "MOVIE";
  const poster = item.coverImage?.large;
  const savedItem = {
    id: `anilist-${item.id}`,
    title,
    year,
    format: isMovie ? "Movie" : "Series",
    poster,
    href: `/anime/anilist/${item.id}`,
  };

  return (
    <article className="poster-card">
      <Link className="poster-card-link" href={savedItem.href}>
        <div className="poster-art">
          {poster ? (
            <PosterImage
              src={poster}
              alt={`${animeTitle} poster`}
              width={342}
              height={513}
              sizes="(max-width: 640px) 42vw, (max-width: 1000px) 22vw, 190px"
            />
          ) : (
            <div className="anilist-poster-placeholder" aria-label={`${animeTitle} poster unavailable`}>
              {title.slice(0, 1)}
            </div>
          )}
          <span className="poster-play" aria-hidden="true">▶</span>
        </div>
        <div className="poster-title">{title}</div>
        <div className="poster-meta">
          {rating > 0 && (
            <span className="poster-rating" aria-label={`Rated ${rating.toFixed(1)} out of 10`}>
              <span aria-hidden="true">★</span> {rating.toFixed(1)}
            </span>
          )}
          {rating > 0 && <span className="poster-meta-dot" aria-hidden="true">·</span>}
          <span>{year || "Anime"}</span>
          <span className="poster-meta-dot" aria-hidden="true">·</span>
          <span>{savedItem.format}</span>
        </div>
      </Link>
      <AddToMyListButton item={savedItem} />
    </article>
  );
}
