import axios from "axios";
import Link from "next/link";
import { isAnime } from "@/lib/tmdb";
import AnimeCard from "./AnimeCard";
import AniListCard from "./AniListCard";
import ContinueWatching from "./ContinueWatching";
import SpotlightCarousel from "./SpotlightCarousel";

const ANILIST_API = "https://graphql.anilist.co";
const HOME_COLLECTIONS_QUERY = `
  query {
    airing: Page(page: 1, perPage: 50) {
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
    popularSeries: Page(page: 1, perPage: 50) {
      media(
        type: ANIME,
        format_in: [TV, TV_SHORT, ONA, OVA, SPECIAL],
        sort: POPULARITY_DESC,
        isAdult: false
      ) {
        id
        format
        seasonYear
        averageScore
        popularity
        coverImage { large }
        title { english romaji native }
      }
    }
    popularMovies: Page(page: 1, perPage: 18) {
      media(
        type: ANIME,
        format: MOVIE,
        sort: POPULARITY_DESC,
        isAdult: false
      ) {
        id
        format
        seasonYear
        averageScore
        popularity
        coverImage { large }
        title { english romaji native }
      }
    }
    romanceAnime: Page(page: 1, perPage: 18) {
      media(
        type: ANIME,
        genre_in: ["Romance"],
        sort: TRENDING_DESC,
        isAdult: false
      ) {
        id
        format
        seasonYear
        averageScore
        popularity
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

const FEATURED_SERIES_LIMIT = 18;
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
  "Dragon Ball Super",
  "Fairy Tail",
  "Bungo Stray Dogs",
  "JoJo's Bizarre Adventure",
];
const SPOTLIGHT_TITLE_ORDER = [
  "blackclover",
  "onepiece",
  "naruto",
  "demonslayerkimetsunoyaiba",
  "jujutsukaisen",
];
const GENRE_NAMES = {
  12: "Adventure",
  14: "Fantasy",
  16: "Animation",
  18: "Drama",
  27: "Horror",
  28: "Action",
  35: "Comedy",
  36: "History",
  37: "Western",
  53: "Thriller",
  80: "Crime",
  878: "Sci-Fi",
  9648: "Mystery",
  10749: "Romance",
  10751: "Family",
  10759: "Action",
  10762: "Kids",
  10763: "News",
  10764: "Reality",
  10765: "Fantasy",
  10766: "Soap",
  10767: "Talk",
  10768: "War",
  10770: "TV Movie",
};
const MORE_POPULAR_TITLES = [
  "Death Note",
  "Fullmetal Alchemist: Brotherhood",
  "Hunter x Hunter",
  "SPY x FAMILY",
  "Mob Psycho 100",
  "Tokyo Revengers",
  "Vinland Saga",
  "Blue Lock",
  "Dr. STONE",
  "The Seven Deadly Sins",
  "Black Butler",
  "One-Punch Man",
  "Cowboy Bebop",
  "Steins;Gate",
  "Cyberpunk: Edgerunners",
  "Sword Art Online",
  "Tokyo Ghoul",
  "Overlord",
  "Re:Zero - Starting Life in Another World",
  "Assassination Classroom",
  "Akame ga Kill!",
  "Noragami",
  "BOCCHI THE ROCK!",
  "Fate/Zero",
  "Code Geass: Lelouch of the Rebellion",
  "Hell's Paradise",
];
const AIRING_SERIES_LIMIT = 14;
const MORE_SERIES_LIMIT = 14;
const POPULAR_SERIES_LIMIT = 24;

function getAniListTitles(item) {
  return [item.title?.english, item.title?.romaji, item.title?.native]
    .filter(Boolean)
    .map(normalizeTitle);
}

async function findAnimeByTitle(title, key) {
  try {
    const { data } = await axios.get("https://api.themoviedb.org/3/search/tv", {
      params: { api_key: key, query: title, include_adult: false },
    });
    const normalizedTitle = normalizeTitle(title);
    return (data.results || []).find((show) => {
      const showTitle = normalizeTitle(show.name || show.original_name);
      return (
        (showTitle === normalizedTitle || showTitle.startsWith(normalizedTitle)) &&
        isSafeAnime(show)
      );
    });
  } catch {
    return null;
  }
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

async function getHomeCollections() {
  const response = await fetch(ANILIST_API, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ query: HOME_COLLECTIONS_QUERY }),
    next: { revalidate: 900 },
  });
  if (!response.ok) {
    throw new Error(`AniList airing anime request failed with status ${response.status}.`);
  }
  const result = await response.json();
  if (result.errors?.length) {
    throw new Error("AniList could not load currently airing anime.");
  }
  const safeAiringShows = (result.data?.airing?.media || [])
    .filter((item) => {
      const isBlackCloverSeason =
        [item.title?.english, item.title?.romaji, item.title?.native]
          .filter(Boolean)
          .some((title) => normalizeTitle(title) === "blackcloverseason2");
      return (
        (item.nextAiringEpisode || isBlackCloverSeason) &&
        isSafeAniListAnime(item)
      );
    });

  const popularMovies = (result.data?.popularMovies?.media || [])
    .filter(isSafeAniListAnime);
  const romanceAnime = (result.data?.romanceAnime?.media || [])
    .filter(isSafeAniListAnime);

  const popularSeries = (result.data?.popularSeries?.media || [])
    .filter(isSafeAniListAnime);

  return { airingShows: safeAiringShows, popularSeries, popularMovies, romanceAnime };
}

export default async function Home({ searchParams }) {
  const key = process.env.NEXT_PUBLIC_TMDB_API_KEY;
  const q = (await searchParams)?.q || "";

  let movies = [];
  let shows = [];
  let airingShows = [];
  let popularSeries = [];
  let featuredPopularSeries = [];
  let moreShows = [];
  let popularMovies = [];
  let romanceAnime = [];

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
    const [popularShows, homeCollections] = await Promise.all([
      getPopularStarterShows(key),
      getHomeCollections(),
    ]);
    shows = popularShows;
    ({ airingShows, popularSeries, popularMovies, romanceAnime } = homeCollections);
    const blackCloverSeason = airingShows.find((show) =>
      [
        show.title?.english,
        show.title?.romaji,
        show.title?.native,
      ]
        .filter(Boolean)
        .some((title) => normalizeTitle(title) === "blackcloverseason2")
    );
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
    shows = shows.slice(0, FEATURED_SERIES_LIMIT);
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
    const existingTitles = [
      ...popularTitles,
      ...airingShows.flatMap((show) =>
        [show.title?.english, show.title?.romaji, show.title?.native].filter(Boolean)
      ),
    ];
    const fetchedMoreShows = await getMorePopularShows(key, existingTitles);
    moreShows = fetchedMoreShows.slice(0, MORE_SERIES_LIMIT);
    const alreadyFeaturedTitles = new Set([
      ...existingTitles,
      ...shows.map((show) => normalizeTitle(show.name || show.original_name)),
      ...moreShows.map((show) => normalizeTitle(show.name || show.original_name)),
    ]);
    romanceAnime = romanceAnime.filter((item) =>
      !getAniListTitles(item).some((title) => alreadyFeaturedTitles.has(title))
    );
    const popularSeriesTitles = new Set([
      ...alreadyFeaturedTitles,
      ...popularMovies.flatMap(getAniListTitles),
      ...romanceAnime.flatMap(getAniListTitles),
    ]);
    const deduplicatedPopularSeries = popularSeries
      .filter((item) => {
        const titles = getAniListTitles(item);
        if (titles.some((title) => popularSeriesTitles.has(title))) return false;
        titles.forEach((title) => popularSeriesTitles.add(title));
        return true;
      })
      .slice(0, POPULAR_SERIES_LIMIT);
    featuredPopularSeries = deduplicatedPopularSeries.slice(0, 6);
    popularSeries = deduplicatedPopularSeries.slice(6);
  }

  const spotlightShows = !q
    ? [
        ...SPOTLIGHT_TITLE_ORDER.map((title) =>
          shows.find((show) =>
            normalizeTitle(show.name || show.original_name).includes(title)
          )
        ),
        ...shows,
      ]
        .filter((show, index, allShows) =>
          show &&
          show.backdrop_path &&
          allShows.findIndex((candidate) => candidate?.id === show.id) === index
        )
        .slice(0, 5)
        .map((show) => ({
          id: show.id,
          title: show.name || show.original_name,
          overview:
            show.overview ||
            "A new adventure is waiting. Explore the collection and find your next favorite anime.",
          backdrop: show.backdrop_path
            ? `https://image.tmdb.org/t/p/w1280${show.backdrop_path}`
            : null,
          poster: show.poster_path
            ? `https://image.tmdb.org/t/p/w342${show.poster_path}`
            : null,
          href: `/anime/tv/${show.id}`,
          watchHref: `/tv/${show.id}`,
          year:
            show.promotedAniListSeason?.seasonYear ||
            show.first_air_date?.slice(0, 4) ||
            null,
          rating: Number(show.vote_average) || null,
          genres: (show.genre_ids || [])
            .map((genreId) => GENRE_NAMES[genreId])
            .filter(Boolean)
            .slice(0, 3),
          hasNewSeason: Boolean(show.promotedAniListSeason),
        }))
    : [];

  return (
    <main className={`site-shell home-shell${q ? "" : " featured-home"}`} id="top">
      {spotlightShows.length > 0 ? (
        <SpotlightCarousel slides={spotlightShows}>
          {!q && <ContinueWatching />}
        </SpotlightCarousel>
      ) : (
        !q && <ContinueWatching />
      )}

      <section className={`catalog-section${q ? "" : " featured-home-primary-section"}`}>
        <div className="section-heading">
          <div>
            <span className="section-eyebrow">{q ? "MATCHING YOUR SEARCH" : "POPULAR ANIME"}</span>
            <h2 id="series">{q ? "Anime series" : "Top Weekly Anime"} <span className="heading-spark">✳</span></h2>
          </div>
          {!q && (
            <div className="section-heading-actions">
              <Link className="section-more-link" href="/anime">View all <span aria-hidden="true">→</span></Link>
            </div>
          )}
        </div>
        <div className={q ? "poster-grid" : "poster-grid home-poster-row"}>
          {shows.map((s) => (
            s.promotedAniListSeason
              ? <AniListCard key={`anilist-${s.promotedAniListSeason.id}`} item={s.promotedAniListSeason} />
              : <AnimeCard key={s.id} item={s} />
          ))}
          {featuredPopularSeries.map((anime) => (
            <AniListCard key={`featured-${anime.id}`} item={anime} />
          ))}
          {shows.length === 0 && featuredPopularSeries.length === 0 && (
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
          {popularSeries.length > 0 && (
            <section className="catalog-section" aria-labelledby="popular-series-title">
              <div className="section-heading">
                <div>
                  <span className="section-eyebrow">MORE TO DISCOVER</span>
                  <h2 id="popular-series-title">Popular Anime Series</h2>
                </div>
                <div className="section-heading-actions">
                  <Link className="section-more-link" href="/anime">
                    View all <span aria-hidden="true">→</span>
                  </Link>
                </div>
              </div>
              <div className="poster-grid home-poster-row">
                {popularSeries.map((anime) => (
                  <AniListCard key={anime.id} item={anime} />
                ))}
              </div>
            </section>
          )}
          {popularMovies.length > 0 && (
            <section className="catalog-section" aria-labelledby="popular-movies-title">
              <div className="section-heading">
                <div>
                  <span className="section-eyebrow">FEATURED FILMS</span>
                  <h2 id="popular-movies-title">Top Weekly Movies</h2>
                </div>
                <div className="section-heading-actions">
                  <Link className="section-more-link" href="/anime?type=movie">
                    View all <span aria-hidden="true">→</span>
                  </Link>
                </div>
              </div>
              <div className="poster-grid home-poster-row">
                {popularMovies.map((movie) => <AniListCard key={movie.id} item={movie} />)}
              </div>
            </section>
          )}
          {romanceAnime.length > 0 && (
            <section className="catalog-section" aria-labelledby="romance-series-title">
              <div className="section-heading">
                <div>
                  <span className="section-eyebrow">A LITTLE HEART</span>
                  <h2 id="romance-series-title">Top Romance Anime</h2>
                </div>
                <div className="section-heading-actions">
                  <Link className="section-more-link" href="/anime?genre=Romance">
                    View all <span aria-hidden="true">→</span>
                  </Link>
                </div>
              </div>
              <div className="poster-grid home-poster-row">
                {romanceAnime.map((anime) => <AniListCard key={anime.id} item={anime} />)}
              </div>
            </section>
          )}
          {airingShows.length > 0 && (
            <section className="catalog-section" aria-labelledby="airing-series-title">
              <div className="section-heading">
                <div>
                  <span className="section-eyebrow">NEW EPISODES</span>
                  <h2 id="airing-series-title">Currently airing <span className="heading-spark">✳</span></h2>
                </div>
                <div className="section-heading-actions">
                  <Link className="section-more-link" href="/anime">View all <span aria-hidden="true">→</span></Link>
                </div>
              </div>
              <div className="poster-grid home-poster-row">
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
                <div className="section-heading-actions">
                  <Link className="section-more-link" href="/anime">View all <span aria-hidden="true">→</span></Link>
                </div>
              </div>
              <div className="poster-grid home-poster-row">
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
    </main>
  );
}