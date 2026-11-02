import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAniListMangaById } from "@/lib/anilist-manga";
import AddToMyListButton from "../../AddToMyListButton";
import { MangaProgressControl } from "../MangaProgress";

const OFFICIAL_CATALOGS = [
  {
    name: "MANGA Plus by SHUEISHA",
    getUrl: (title) =>
      `https://mangaplus.shueisha.co.jp/search?title=${encodeURIComponent(title)}`,
  },
  {
    name: "VIZ",
    getUrl: (title) =>
      `https://www.viz.com/search?search=${encodeURIComponent(title)}`,
  },
  {
    name: "Kodansha",
    getUrl: (title) =>
      `https://kodansha.us/search/?q=${encodeURIComponent(title)}`,
  },
];

function cleanDescription(description) {
  return (description || "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n\n")
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .trim();
}

function getTitle(manga) {
  return (
    manga.title?.english ||
    manga.title?.romaji ||
    manga.title?.native ||
    "Manga details"
  );
}

function formatStatus(status) {
  return status
    ? status.toLowerCase().replaceAll("_", " ")
    : "Status unknown";
}

export async function generateMetadata({ params }) {
  const { id } = await params;
  const manga = await getAniListMangaById(id);
  if (!manga || manga.isAdult) return { title: "Manga not found" };

  const title = getTitle(manga);
  return {
    title,
    description:
      cleanDescription(manga.description) ||
      `Manga details and official reading options for ${title}.`,
  };
}

export default async function MangaDetails({ params }) {
  const { id } = await params;
  const manga = await getAniListMangaById(id);
  if (!manga || manga.isAdult) notFound();

  const title = getTitle(manga);
  const poster = manga.coverImage?.extraLarge || manga.coverImage?.large;
  const description = cleanDescription(manga.description);
  const savedItem = {
    id: `anilist-manga-${manga.id}`,
    mediaType: "manga",
    title,
    year: manga.startDate?.year || null,
    format: "Manga",
    poster,
    href: `/manga/${manga.id}`,
  };
  const facts = [
    { label: "Status", value: formatStatus(manga.status) },
    { label: "Chapters", value: manga.chapters || "Unknown" },
    { label: "Volumes", value: manga.volumes || "Unknown" },
    { label: "Year", value: manga.startDate?.year || "Unknown" },
  ];

  return (
    <main className="site-shell manga-detail-shell">
      <Link className="back-link" href="/manga">← Back to manga</Link>
      <article className="manga-detail">
        <div className="manga-detail-cover">
          {poster ? (
            <Image
              src={poster}
              alt={`${title} cover`}
              width={450}
              height={675}
              sizes="(max-width: 700px) 42vw, 280px"
              unoptimized
              priority
            />
          ) : (
            <div className="anilist-poster-placeholder">{title.slice(0, 1)}</div>
          )}
        </div>
        <div className="manga-detail-copy">
          <span className="section-eyebrow">MANGA DETAILS</span>
          <h1>{title}</h1>
          {manga.title?.native && manga.title.native !== title && (
            <p className="manga-native-title">{manga.title.native}</p>
          )}
          <dl className="manga-facts">
            {facts.map(({ label, value }) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          {manga.genres?.length > 0 && (
            <ul className="manga-genres" aria-label="Genres">
              {manga.genres.map((genre) => <li key={genre}>{genre}</li>)}
            </ul>
          )}
          {description && <p className="manga-description">{description}</p>}

          <div className="manga-detail-actions">
            <AddToMyListButton item={savedItem} />
            <span>Save this manga to My List</span>
          </div>

          <MangaProgressControl
            manga={{
              id: manga.id,
              title,
              poster,
              chapters: manga.chapters,
            }}
          />

          <section className="manga-reading-options" aria-labelledby="official-reading-heading">
            <h2 id="official-reading-heading">Find it at an official publisher</h2>
            <p>
              Search these publisher catalogs for an official edition. Reading
              availability can depend on the title and your region.
            </p>
            <div className="manga-provider-links">
              {OFFICIAL_CATALOGS.map((catalog) => (
                <a
                  className="manga-provider-link"
                  href={catalog.getUrl(title)}
                  key={catalog.name}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {catalog.name} <span aria-hidden="true">↗</span>
                </a>
              ))}
            </div>
          </section>
        </div>
      </article>
    </main>
  );
}
