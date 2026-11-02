import Image from "next/image";
import Link from "next/link";
import AddToMyListButton from "./AddToMyListButton";

export default function MangaCard({ item }) {
  const title =
    item.title?.english ||
    item.title?.romaji ||
    item.title?.native ||
    "Untitled manga";
  const poster = item.coverImage?.large;
  const rating = Number(item.averageScore) / 10;
  const savedItem = {
    id: `anilist-manga-${item.id}`,
    mediaType: "manga",
    title,
    year: item.startDate?.year || null,
    format: "Manga",
    poster,
    href: `/manga/${item.id}`,
  };

  return (
    <article className="poster-card manga-card">
      <Link className="poster-card-link" href={savedItem.href}>
        <div className="poster-art">
          {poster ? (
            <Image
              src={poster}
              alt={`${title} cover`}
              width={342}
              height={513}
              sizes="(max-width: 640px) 42vw, (max-width: 1000px) 22vw, 190px"
              unoptimized
            />
          ) : (
            <div className="anilist-poster-placeholder" aria-label={`${title} cover unavailable`}>
              {title.slice(0, 1)}
            </div>
          )}
          {rating > 0 && (
            <span className="poster-rating" aria-label={`Rated ${rating.toFixed(1)} out of 10`}>
              <span aria-hidden="true">★</span> {rating.toFixed(1)}
            </span>
          )}
        </div>
        <div className="poster-title">{title}</div>
        <div className="poster-meta">
          <span>{savedItem.year || "Manga"}</span>
          <span className="poster-meta-dot" aria-hidden="true">·</span>
          <span>{item.chapters ? `${item.chapters} chapters` : "Manga"}</span>
        </div>
      </Link>
      <AddToMyListButton item={savedItem} />
    </article>
  );
}
