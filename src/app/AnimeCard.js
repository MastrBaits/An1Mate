import Link from "next/link";
import AddToMyListButton from "./AddToMyListButton";
import PosterImage from "./PosterImage";

export default function AnimeCard({ item }) {
  const isMovie = Boolean(item.title);
  const name = item.title || item.name || item.original_name;
  if (!item.poster_path) return null;

  const releaseDate = item.release_date || item.first_air_date;
  const year = releaseDate ? releaseDate.slice(0, 4) : null;
  const rating = Number(item.vote_average);
  const savedItem = {
    id: `tmdb-${isMovie ? "movie" : "tv"}-${item.id}`,
    title: name,
    year,
    format: isMovie ? "Movie" : "Series",
    poster: `https://image.tmdb.org/t/p/w342${item.poster_path}`,
    href: isMovie ? `/anime/movie/${item.id}` : `/anime/tv/${item.id}`,
  };

  return (
    <article className="poster-card">
      <Link className="poster-card-link" href={savedItem.href}>
        <div className="poster-art">
          <PosterImage
            src={savedItem.poster}
            alt={`${name} poster`}
            width={342}
            height={513}
            sizes="(max-width: 640px) 42vw, (max-width: 1000px) 22vw, 190px"
          />
          <span className="poster-play" aria-hidden="true">▶</span>
        </div>
        <div className="poster-title">{name}</div>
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
