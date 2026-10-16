import Image from "next/image";
import Link from "next/link";

export default function AnimeCard({ item }) {
  const isMovie = Boolean(item.title);
  const name = item.title || item.name || item.original_name;
  if (!item.poster_path) return null;

  const releaseDate = item.release_date || item.first_air_date;
  const year = releaseDate ? releaseDate.slice(0, 4) : null;
  const rating = Number(item.vote_average);

  return (
    <Link
      className="poster-card"
      href={isMovie ? `/anime/movie/${item.id}` : `/anime/tv/${item.id}`}
    >
      <div className="poster-art">
        <Image
          src={`https://image.tmdb.org/t/p/w342${item.poster_path}`}
          alt={`${name} poster`}
          width={342}
          height={513}
          sizes="(max-width: 640px) 42vw, (max-width: 1000px) 22vw, 190px"
          unoptimized
        />
        {rating > 0 && (
          <span className="poster-rating" aria-label={`Rated ${rating.toFixed(1)} out of 10`}>
            <span aria-hidden="true">★</span> {rating.toFixed(1)}
          </span>
        )}
        <span className="poster-play" aria-hidden="true">▶</span>
      </div>
      <div className="poster-title">{name}</div>
      <div className="poster-meta">
        <span>{year || "Anime"}</span>
        <span className="poster-meta-dot" aria-hidden="true">·</span>
        <span>{isMovie ? "Movie" : "Series"}</span>
      </div>
    </Link>
  );
}
