import axios from "axios";
import Link from "next/link";
import AnimeCard from "../AnimeCard";
import AniListCard from "../AniListCard";
import FilterSelect from "./FilterSelect";
import SearchBar from "../SearchBar";
import { ANILIST_GENRES, getAniListCatalogPage } from "@/lib/anilist-catalog";
import { isAnime } from "@/lib/tmdb";

const MAX_TMDB_PAGE = 500;
const MAX_CATALOG_PAGE = 5000;
const ANIMATION_GENRE_ID = 16;
const EXCLUDED_CATALOG_TITLES = [
  "Doraemon",
  "Souryo to Majiwaru Shikiyoku no Yoru ni...",
  "Chibi Maruko",
  "Pokemon",
];
const SORT_OPTIONS = [
  { value: "popularity.desc", label: "Most popular" },
  { value: "vote_average.desc", label: "Top rated" },
  { value: "first_air_date.desc", label: "Recently released" },
];
const MOVIE_SORT_OPTIONS = [
  { value: "popularity.desc", label: "Most popular" },
  { value: "vote_average.desc", label: "Top rated" },
  { value: "release_date.desc", label: "Recently released" },
];
const TMDB_GENRE_IDS = {
  Action: { tv: 10759, movie: 28 },
  Adventure: { tv: 10759, movie: 12 },
  Comedy: { tv: 35, movie: 35 },
  Drama: { tv: 18, movie: 18 },
  Fantasy: { tv: 10765, movie: 14 },
  Horror: { movie: 27 },
  Music: { movie: 10402 },
  Mystery: { tv: 9648, movie: 9648 },
  Romance: { tv: 10749, movie: 10749 },
  "Sci-Fi": { tv: 10765, movie: 878 },
};

function normalizeTitle(title) {
  return (title || "")
    .normalize("NFKD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, "");
}

function isCatalogTitleExcluded(titles) {
  const normalizedTitles = titles.filter(Boolean).map(normalizeTitle);
  return EXCLUDED_CATALOG_TITLES.some((excludedTitle) => {
    const normalizedExcludedTitle = normalizeTitle(excludedTitle);
    return normalizedTitles.some((title) =>
      title.includes(normalizedExcludedTitle)
    );
  });
}

function getTmdbTitles(item, type) {
  return type === "movie"
    ? [item.title, item.original_title]
    : [item.name, item.original_name];
}

function getSelectedValue(value, allowed, fallback) {
  return typeof value === "string" && allowed.includes(value) ? value : fallback;
}

function browseHref(page, filters) {
  const params = new URLSearchParams({ ...filters, page: String(page) });
  return `/anime?${params.toString()}`;
}

export const metadata = {
  title: "Browse anime",
  description: "Browse thousands of anime series and films from TMDB and AniList.",
};

export default async function BrowseAnime({ searchParams }) {
  const params = await searchParams;
  const requestedPage = Number.parseInt(params?.page, 10);
  const page = Number.isInteger(requestedPage)
    ? Math.max(1, Math.min(MAX_CATALOG_PAGE, requestedPage))
    : 1;
  const type = params?.type === "movie" ? "movie" : "tv";
  const key = process.env.NEXT_PUBLIC_TMDB_API_KEY;
  const genres = ANILIST_GENRES;
  const genre = getSelectedValue(
    params?.genre,
    genres,
    ""
  );
  const sortOptions = type === "movie" ? MOVIE_SORT_OPTIONS : SORT_OPTIONS;
  const sort = getSelectedValue(
    params?.sort,
    sortOptions.map((option) => option.value),
    "popularity.desc"
  );
  const filters = { type, genre, sort };
  const aniListSort =
    sort === "vote_average.desc"
      ? "score"
      : sort === "first_air_date.desc" || sort === "release_date.desc"
        ? "recent"
        : "popularity";
  const [aniListData, tmdbResponse] = await Promise.all([
    getAniListCatalogPage({
      page,
      type,
      genre,
      sort: aniListSort,
    }),
    page <= MAX_TMDB_PAGE && (!genre || TMDB_GENRE_IDS[genre]?.[type])
      ? axios.get(`https://api.themoviedb.org/3/discover/${type}`, {
          params: {
            api_key: key,
            with_genres: genre
              ? `${ANIMATION_GENRE_ID},${TMDB_GENRE_IDS[genre][type]}`
              : String(ANIMATION_GENRE_ID),
            with_original_language: "ja",
            sort_by: sort,
            page,
            ...(sort === "vote_average.desc" ? { "vote_count.gte": 50 } : {}),
          },
        })
      : Promise.resolve(null),
  ]);

  const tmdbResults = (tmdbResponse?.data.results || [])
    .filter(isAnime)
    .filter((item) => !isCatalogTitleExcluded(getTmdbTitles(item, type)))
    .map((item) => ({ source: "tmdb", item }));
  const tmdbTitleKeys = new Set(
    tmdbResults.flatMap(({ item }) =>
      getTmdbTitles(item, type).map(normalizeTitle)
    )
  );
  const aniListResults = (aniListData.media || [])
    .filter((item) => {
      const titles = [
        item.title?.english,
        item.title?.romaji,
        item.title?.native,
      ].filter(Boolean);
      return (
        !isCatalogTitleExcluded(titles) &&
        !titles.some((title) => tmdbTitleKeys.has(normalizeTitle(title)))
      );
    })
    .map((item) => ({ source: "anilist", item }));
  const results = [];
  const combinedLength = Math.max(tmdbResults.length, aniListResults.length);
  for (let index = 0; index < combinedLength; index += 1) {
    if (tmdbResults[index]) results.push(tmdbResults[index]);
    if (aniListResults[index]) results.push(aniListResults[index]);
  }
  const totalPages = Math.min(
    Math.max(
      tmdbResponse?.data.total_pages || 1,
      aniListData.pageInfo?.lastPage || 1
    ),
    MAX_CATALOG_PAGE
  );
  const title = type === "movie" ? "Anime films" : "Anime series";
  return (
    <main className="site-shell" id="top">
      <header className="topbar">
        <Link className="brand" href="/">
          <span className="brand-mark" aria-hidden="true">A</span>
          <span>Ani<span className="brand-accent">Mate</span></span>
        </Link>
        <SearchBar />
        <Link className="topbar-link" href="/">Home <span aria-hidden="true">→</span></Link>
      </header>

      <form className="browse-filters" action="/anime" method="get">
        <FilterSelect
          name="type"
          label="Category"
          value={type}
          options={[
            { value: "tv", label: "Anime series" },
            { value: "movie", label: "Anime films" },
          ]}
        />
        <FilterSelect
          name="genre"
          label="Genre"
          value={genre}
          options={[
            { value: "", label: "All genres" },
            ...genres.map((item) => ({ value: item, label: item })),
          ]}
        />
        <FilterSelect
          name="sort"
          label="Sort by"
          value={sort}
          options={sortOptions}
        />
        <button className="browse-filter-button" type="submit">Apply filters</button>
      </form>

      <section className="browse-section" aria-label={title}>
        {results.length > 0 ? (
          <div className="poster-grid browse-grid">
            {results.map(({ source, item }) => source === "anilist"
              ? <AniListCard key={`anilist-${item.id}`} item={item} />
              : <AnimeCard key={`tmdb-${item.id}`} item={item} />)}
          </div>
        ) : (
          <div className="empty-state">
            <span aria-hidden="true">⌕</span>
            <p>No titles found with these filters. Try a different genre or year.</p>
          </div>
        )}

        <nav className="pagination" aria-label="Anime pages">
          {page > 1 ? (
            <Link className="page-button" href={browseHref(page - 1, filters)} rel="prev">
              ← Previous
            </Link>
          ) : <span className="page-button page-button-disabled">← Previous</span>}
          <span className="page-indicator">
            <strong>{String(page).padStart(2, "0")}</strong>
            <span>PAGE</span>
            <span className="page-range">{results.length} {type === "movie" ? "anime films" : "anime series"}</span>
          </span>
          {page < totalPages ? (
            <Link className="page-button" href={browseHref(page + 1, filters)} rel="next">
              Next page →
            </Link>
          ) : <span className="page-button page-button-disabled">Next page →</span>}
        </nav>
      </section>

      <footer className="site-footer">
        <Link className="brand footer-brand" href="/">
          <span className="brand-mark" aria-hidden="true">A</span>
          <span>Ani<span className="brand-accent">Mate</span></span>
        </Link>
        <span>Find your next anime obsession.</span>
        <a href="#top">Back to top ↑</a>
      </footer>
    </main>
  );
}
