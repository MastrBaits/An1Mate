import Link from "next/link";
import MangaCard from "../MangaCard";
import { getAniListMangaPage, MANGA_GENRES } from "@/lib/anilist-manga";

const MAX_PAGE = 500;
const SORT_OPTIONS = [
  { value: "popularity", label: "Most popular" },
  { value: "score", label: "Top rated" },
  { value: "recent", label: "Recently updated" },
];

function getValue(value, allowed, fallback) {
  return typeof value === "string" && allowed.includes(value) ? value : fallback;
}

function getPageHref(page, filters) {
  const params = new URLSearchParams({
    ...filters,
    page: String(page),
  });
  return `/manga?${params.toString()}`;
}

export const metadata = {
  title: "Browse manga",
  description:
    "Discover manga, search by title, and find official publisher reading options.",
};

export default async function BrowseManga({ searchParams }) {
  const params = await searchParams;
  const requestedPage = Number.parseInt(params?.page, 10);
  const page = Number.isInteger(requestedPage)
    ? Math.max(1, Math.min(MAX_PAGE, requestedPage))
    : 1;
  const search =
    typeof params?.q === "string" ? params.q.trim().slice(0, 80) : "";
  const genre = getValue(params?.genre, MANGA_GENRES, "");
  const sort = getValue(
    params?.sort,
    SORT_OPTIONS.map((option) => option.value),
    "popularity"
  );
  const catalog = await getAniListMangaPage({ page, search, genre, sort });
  const results = catalog.media || [];
  const totalPages = Math.min(catalog.pageInfo?.lastPage || 1, MAX_PAGE);
  const filters = { q: search, genre, sort };

  return (
    <main className="site-shell manga-shell">
      <section className="manga-heading">
        <span className="section-eyebrow">OFFICIAL READING OPTIONS</span>
        <h1>Browse manga</h1>
        <p>
          Discover manga and find official publisher catalogs where you can read
          it. Availability varies by title and region.
        </p>
      </section>

      <form className="manga-filters" action="/manga" method="get">
        <label className="manga-search-field">
          <span>Search titles</span>
          <input
            type="search"
            name="q"
            defaultValue={search}
            maxLength={80}
            placeholder="Search manga"
          />
        </label>
        <label>
          <span>Genre</span>
          <select name="genre" defaultValue={genre}>
            <option value="">All genres</option>
            {MANGA_GENRES.map((name) => (
              <option value={name} key={name}>{name}</option>
            ))}
          </select>
        </label>
        <label>
          <span>Sort by</span>
          <select name="sort" defaultValue={sort}>
            {SORT_OPTIONS.map((option) => (
              <option value={option.value} key={option.value}>{option.label}</option>
            ))}
          </select>
        </label>
        <button className="browse-filter-button" type="submit">
          Find manga
        </button>
      </form>

      <section className="browse-section" aria-label="Manga catalog">
        {results.length > 0 ? (
          <div className="poster-grid browse-grid">
            {results.map((item) => <MangaCard key={item.id} item={item} />)}
          </div>
        ) : (
          <div className="empty-state">
            <span aria-hidden="true">⌕</span>
            <p>No manga found. Try another title or genre.</p>
          </div>
        )}

        <nav className="pagination" aria-label="Manga pages">
          {page > 1 ? (
            <Link
              className="page-button"
              href={getPageHref(page - 1, filters)}
              rel="prev"
            >
              ← Previous
            </Link>
          ) : (
            <span className="page-button page-button-disabled">← Previous</span>
          )}
          <span className="page-indicator">
            <strong>{String(page).padStart(2, "0")}</strong>
            <span>PAGE</span>
            <span className="page-range">{results.length} manga</span>
          </span>
          {page < totalPages ? (
            <Link
              className="page-button"
              href={getPageHref(page + 1, filters)}
              rel="next"
            >
              Next page →
            </Link>
          ) : (
            <span className="page-button page-button-disabled">Next page →</span>
          )}
        </nav>
      </section>
    </main>
  );
}
