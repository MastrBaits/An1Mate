import axios from "axios";
import Link from "next/link";
import { isAnime } from "@/lib/tmdb";
import AnimeCard from "./AnimeCard";
import AniListCard from "./AniListCard";
import SearchBar from "./SearchBar";

const ANILIST_API = "https://graphql.anilist.co";
const CURRENTLY_AIRING_QUERY = `
  query {
    Page(page: 1, perPage: 30) {
      media(
        type: ANIME,
        status: RELEASING,
        sort: TRENDING_DESC,
        isAdult: false
      ) {
        id
        format
        seasonYear
        averageScore
        popularity
        nextAiringEpisode { episode airingAt }
        coverImage { large }
        title { english romaji native }
      }
    }
  }
`;

const EXCLUDED_ADULT_TITLES = [
  "hentai",
  "uncensored",
  "Adam's Sweet Agony",
  "Caressing My Hibernating Bear",
  "Chibi Maruko",
  "Doraemon",
  "Harem Camp",
  "Majiwaru",
  "overflow",
  "Pokemon",
  "Sweet Punishment: I'm the Guard's Personal Pet",
];

function normalizeTitle(title) {
  return (title || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, "");
}

function isSafeAnime(item) {
  const normalizedName = normalizeTitle(
    item.name || item.title || item.original_name
  );
  return (
    isAnime(item) &&
    !EXCLUDED_ADULT_TITLES.some((title) =>
      normalizedName.includes(normalizeTitle(title))
    )
  );
}

function isSafeAniListAnime(item) {
  const titles = [
    item.title?.english,
    item.title?.romaji,
    item.title?.native,
  ].filter(Boolean);
  return !EXCLUDED_ADULT_TITLES.some((excludedTitle) =>
    titles.some((title) =>
      normalizeTitle(title).includes(normalizeTitle(excludedTitle))
    )
  );
}

const FEATURED_SERIES_LIMIT = 20;
const POPULAR_STARTER_TITLES = [
  "Black Clover",
  "One Piece",
  "Naruto",
  "Demon Slayer: Kimetsu no Yaiba",
  "Jujutsu Kaisen",
  "Attack on Titan",
  "My Hero Academia",
  "Bleach",
  "Dragon Ball Z",
  "Solo Leveling",
  "Frieren: Beyond Journey's End",
  "Chainsaw Man",
  "Haikyu!!",
  "Kaguya-sama: Love is War",
];
const MORE_POPULAR_TITLES = [
  "Death Note",
  "Fullmetal Alchemist: Brotherhood",
  "Hunter x Hunter",
  "SPY x FAMILY",
  "Mob Psycho 100",
  "Tokyo Revengers",
  "Code Geass",
  "Vinland Saga",
  "Blue Lock",
  "Dr. STONE",
  "The Seven Deadly Sins",
  "Black Butler",
];
const AIRING_SERIES_LIMIT = 12;

async function findAnimeByTitle(title, key) {
  const { data } = await axios.get("https://api.themoviedb.org/3/search/tv", {
    params: { api_key: key, query: title, include_adult: false },
  });
  const normalizedTitle = normalizeTitle(title);
  return (data.results || []).find(
    (show) =>
      normalizeTitle(show.name || show.original_name) === normalizedTitle &&
      isSafeAnime(show)
  );
}

async function getPopularStarterShows(key) {
  const shows = await Promise.all(
    POPULAR_STARTER_TITLES.map((title) => findAnimeByTitle(title, key))
  );
  return shows.filter(Boolean);
}

async function getMorePopularShows(key, excludedTitles) {
  const shows = await Promise.all(
    MORE_POPULAR_TITLES.map((title) => findAnimeByTitle(title, key))
  );
  const normalizedExcludedTitles = new Set(excludedTitles.map(normalizeTitle));
  return shows.filter((show) => {
    const normalizedTitle = normalizeTitle(show?.name || show?.original_name);
    return show && !normalizedExcludedTitles.has(normalizedTitle);
  });
}

async function getCurrentlyAiringShows() {
  const response = await fetch(ANILIST_API, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ query: CURRENTLY_AIRING_QUERY }),
    next: { revalidate: 900 },
  });
  if (!response.ok) {
    throw new Error(`AniList airing anime request failed with status ${response.status}.`);
  }
  const result = await response.json();
  if (result.errors?.length) {
    throw new Error("AniList could not load currently airing anime.");
  }
  return (result.data?.Page?.media || [])
    .filter((item) => item.nextAiringEpisode && isSafeAniListAnime(item))
    .slice(0, AIRING_SERIES_LIMIT);
}

export default async function Home({ searchParams }) {
  const key = process.env.NEXT_PUBLIC_TMDB_API_KEY;
  const q = (await searchParams)?.q || "";

  let movies = [];
  let shows = [];
  let airingShows = [];
  let moreShows = [];

  if (q) {
    const [m, t] = await Promise.all([
      axios.get(
        `https://api.themoviedb.org/3/search/movie?api_key=${key}&query=${encodeURIComponent(q)}`
      ),
      axios.get(
        `https://api.themoviedb.org/3/search/tv?api_key=${key}&query=${encodeURIComponent(q)}`
      ),
    ]);
    movies = (m.data.results || []).filter(isSafeAnime);
    shows = (t.data.results || []).filter(isSafeAnime);
  } else {
    [shows, airingShows] = await Promise.all([
      getPopularStarterShows(key),
      getCurrentlyAiringShows(),
    ]);
    shows = shows.slice(0, FEATURED_SERIES_LIMIT);
    const blackCloverSeason = airingShows.find((show) =>
      [
        show.title?.english,
        show.title?.romaji,
        show.title?.native,
      ]
        .filter(Boolean)
        .some((title) => normalizeTitle(title) === "blackcloverseason2")
    );
    const popularTitles = new Set(
      shows.map((show) => normalizeTitle(show.name || show.original_name))
    );
    airingShows = airingShows
      .filter((show) =>
        ![
          show.title?.english,
          show.title?.romaji,
          show.title?.native,
        ]
          .filter(Boolean)
          .some((title) => popularTitles.has(normalizeTitle(title)))
      )
      .filter((show) => show.id !== blackCloverSeason?.id)
      .slice(0, AIRING_SERIES_LIMIT);
    if (blackCloverSeason) {
        const promotedSeason = {
          ...blackCloverSeason,
          displayTitle: "Black Clover",
        };
        shows = shows.map((show) =>
          normalizeTitle(show.name || show.original_name) === "blackclover"
            ? { ...show, promotedAniListSeason: promotedSeason }
            : show
        );
      }
    const existingTitles = [
      ...popularTitles,
      ...airingShows.flatMap((show) =>
        [show.title?.english, show.title?.romaji, show.title?.native].filter(Boolean)
      ),
    ];
    moreShows = await getMorePopularShows(key, existingTitles);
  }

  const featured = !q ? shows[0] : null;
  const featuredTitle = featured?.name || featured?.original_name;
  const featuredBackdrop = featured?.backdrop_path
    ? `https://image.tmdb.org/t/p/w1280${featured.backdrop_path}`
    : null;

  return (
    <main className="site-shell" id="top">
      <header className="topbar">
        <Link className="brand" href="/">
          <span className="brand-mark" aria-hidden="true">A</span>
          <span>Ani<span className="brand-accent">Mate</span></span>
        </Link>
        <SearchBar initialValue={q} />
        <Link className="topbar-link" href="/anime">Browse all anime <span aria-hidden="true">→</span></Link>
      </header>

      {featured && (
        <section
          className="spotlight"
          style={featuredBackdrop ? { "--spotlight-image": `url("${featuredBackdrop}")` } : undefined}
          aria-label="Featured anime"
        >
          <div className="spotlight-content">
            <span className="spotlight-kicker"><span className="live-dot" /> YOUR NEXT FAVORITE</span>
            <h1>{featuredTitle}</h1>
            <p>{featured.overview || "A new adventure is waiting. Explore the collection and find your next favorite anime."}</p>
            <div className="spotlight-actions">
              <Link className="button-primary" href={`/anime/tv/${featured.id}`}>
                <span aria-hidden="true">▶</span> Start watching
              </Link>
              <a className="button-secondary" href="#series">Explore series <span aria-hidden="true">↓</span></a>
            </div>
          </div>
          <div className="spotlight-index" aria-hidden="true"><span>01</span> / FEATURED</div>
        </section>
      )}

      <section className="catalog-section">
        <div className="section-heading">
          <div>
            <span className="section-eyebrow">{q ? "MATCHING YOUR SEARCH" : "POPULAR ANIME"}</span>
            <h2 id="series">{q ? "Anime series" : "Popular series"} <span className="heading-spark">✳</span></h2>
          </div>
        </div>
        <div className="poster-grid">
          {shows.map((s) => (
            s.promotedAniListSeason
              ? <AniListCard key={`anilist-${s.promotedAniListSeason.id}`} item={s.promotedAniListSeason} />
              : <AnimeCard key={s.id} item={s} />
          ))}
          {shows.length === 0 && (
            <div className="empty-state">
              <span aria-hidden="true">⌕</span>
              <p>No anime series found{q ? ` for “${q}”` : ""}.</p>
              {q && <Link href="/">Browse popular titles instead</Link>}
            </div>
          )}
        </div>
      </section>

      {!q && (
        <>
          {airingShows.length > 0 && (
            <section className="catalog-section" aria-labelledby="airing-series-title">
              <div className="section-heading">
                <div>
                  <span className="section-eyebrow">NEW EPISODES</span>
                  <h2 id="airing-series-title">Currently airing <span className="heading-spark">✳</span></h2>
                </div>
              </div>
              <div className="poster-grid">
                {airingShows.map((show) => <AniListCard key={show.id} item={show} />)}
              </div>
            </section>
          )}
          {moreShows.length > 0 && (
            <section className="catalog-section" aria-labelledby="more-popular-series-title">
              <div className="section-heading">
                <div>
                  <span className="section-eyebrow">MORE FAN FAVORITES</span>
                  <h2 id="more-popular-series-title">Keep exploring <span className="heading-spark">✳</span></h2>
                </div>
              </div>
              <div className="poster-grid">
                {moreShows.map((show) => <AnimeCard key={show.id} item={show} />)}
              </div>
            </section>
          )}
        </>
      )}

      {q ? (
        <section className="catalog-section">
          <div className="section-heading">
            <div>
              <span className="section-eyebrow">MORE TO DISCOVER</span>
              <h2>Anime movies <span className="heading-spark">✳</span></h2>
            </div>
          </div>
          <div className="poster-grid">
            {movies.map((movie) => <AnimeCard key={movie.id} item={movie} />)}
            {movies.length === 0 && (
              <div className="empty-state">
                <span aria-hidden="true">⌕</span>
                <p>No anime movies found for “{q}”.</p>
                <Link href="/">Browse popular titles instead</Link>
              </div>
            )}
          </div>
        </section>
      ) : null}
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