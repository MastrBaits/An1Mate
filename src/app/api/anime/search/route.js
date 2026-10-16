import axios from "axios";
import { NextResponse } from "next/server";
import { isAnime } from "@/lib/tmdb";

const TMDB_API = "https://api.themoviedb.org/3";
const ANILIST_API = "https://graphql.anilist.co";
const RESULT_LIMIT = 20;
const SHORT_QUERY_LENGTH = 2;

const ANILIST_SEARCH_QUERY = `
  query ($search: String!) {
    Page(page: 1, perPage: 20) {
      media(search: $search, type: ANIME, sort: POPULARITY_DESC, isAdult: false) {
        id
        format
        seasonYear
        popularity
        coverImage { large }
        title { english romaji native }
        synonyms
      }
    }
  }
`;

const ANILIST_POPULAR_QUERY = `
  query {
    Page(page: 1, perPage: 100) {
      media(type: ANIME, sort: POPULARITY_DESC, isAdult: false) {
        id
        format
        seasonYear
        popularity
        coverImage { large }
        title { english romaji native }
        synonyms
      }
    }
  }
`;

function normalizeTitle(title) {
  return (title || "")
    .normalize("NFKD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, "");
}

function getAniListAliases(item, query) {
  const officialTitles = [
    item.title.english,
    item.title.romaji,
    item.title.native,
  ];
  return normalizeTitle(query).length <= SHORT_QUERY_LENGTH
    ? officialTitles
    : [...officialTitles, ...(item.synonyms || [])];
}

function makeResult(item, source, kind, query, aliases = [], popularity = 0) {
  const title = item.title || item.name || item.original_name;
  const normalizedQuery = normalizeTitle(query);
  const rank = [title, ...aliases]
    .map(normalizeTitle)
    .reduce((bestRank, normalizedTitle) => {
      if (normalizedTitle === normalizedQuery) return Math.min(bestRank, 0);
      if (normalizedTitle.startsWith(normalizedQuery)) return Math.min(bestRank, 1);
      if (normalizedQuery.length > SHORT_QUERY_LENGTH &&
        normalizedTitle.includes(normalizedQuery)) return Math.min(bestRank, 2);
      return bestRank;
    }, 3);
  return {
    id: item.id,
    source,
    kind,
    title,
    year: item.year || null,
    poster: item.poster || null,
    popularity: Number(popularity) || 0,
    href: source === "anilist"
      ? `/anime/anilist/${item.id}`
      : `/anime/${kind === "Movie" ? "movie" : "tv"}/${item.id}`,
    rank,
  };
}

async function getTmdbResults(query, key) {
  const [tvResponse, movieResponse] = await Promise.all([
    axios.get(`${TMDB_API}/search/tv`, {
      params: { api_key: key, query, include_adult: false, page: 1 },
    }),
    axios.get(`${TMDB_API}/search/movie`, {
      params: { api_key: key, query, include_adult: false, page: 1 },
    }),
  ]);

  const shows = (tvResponse.data.results || [])
    .filter(isAnime)
    .map((item) =>
      makeResult(
        {
          ...item,
          year: item.first_air_date?.slice(0, 4),
          poster: item.poster_path
            ? `https://image.tmdb.org/t/p/w185${item.poster_path}`
            : null,
        },
        "tmdb",
        "Series",
        query,
        [],
        item.popularity
      )
    );
  const movies = (movieResponse.data.results || [])
    .filter(isAnime)
    .map((item) =>
      makeResult(
        {
          ...item,
          year: item.release_date?.slice(0, 4),
          poster: item.poster_path
            ? `https://image.tmdb.org/t/p/w185${item.poster_path}`
            : null,
        },
        "tmdb",
        "Movie",
        query,
        [],
        item.popularity
      )
    );
  return [...shows, ...movies];
}

async function getAniListResults(query) {
  const response = await fetch(ANILIST_API, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      query: ANILIST_SEARCH_QUERY,
      variables: { search: query },
    }),
    next: { revalidate: 60 },
  });
  if (!response.ok) {
    throw new Error(`AniList search failed with status ${response.status}.`);
  }
  const data = await response.json();
  if (data.errors?.length) throw new Error("AniList search could not complete.");

  return (data.data?.Page?.media || []).map((item) =>
    makeResult(
      {
        id: item.id,
        title: item.title.english || item.title.romaji || item.title.native,
        year: item.seasonYear,
        poster: item.coverImage?.large,
      },
      "anilist",
      item.format === "MOVIE" ? "Movie" : "Series",
      query,
      getAniListAliases(item, query),
      item.popularity
    )
  ).filter((result) => result.rank < 3);
}

async function getPopularAniListResults(query) {
  const response = await fetch(ANILIST_API, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ query: ANILIST_POPULAR_QUERY }),
    next: { revalidate: 300 },
  });
  if (!response.ok) {
    throw new Error(`AniList popular search failed with status ${response.status}.`);
  }
  const data = await response.json();
  if (data.errors?.length) throw new Error("AniList popular search could not complete.");

  return (data.data?.Page?.media || []).map((item) =>
    makeResult(
      {
        id: item.id,
        title: item.title.english || item.title.romaji || item.title.native,
        year: item.seasonYear,
        poster: item.coverImage?.large,
      },
      "anilist",
      item.format === "MOVIE" ? "Movie" : "Series",
      query,
      getAniListAliases(item, query),
      item.popularity
    )
  ).filter((result) => result.rank < 3);
}

async function getPopularTmdbResults(query, key) {
  const results = await Promise.all(["tv", "movie"].map(async (type) => {
    const { data } = await axios.get(`${TMDB_API}/discover/${type}`, {
      params: {
        api_key: key,
        with_genres: 16,
        with_original_language: "ja",
        sort_by: "popularity.desc",
        page: 1,
      },
    });
    return (data.results || [])
      .filter(isAnime)
      .map((item) =>
        makeResult(
          {
            ...item,
            year: (type === "tv" ? item.first_air_date : item.release_date)?.slice(0, 4),
            poster: item.poster_path
              ? `https://image.tmdb.org/t/p/w185${item.poster_path}`
              : null,
          },
          "tmdb",
          type === "tv" ? "Series" : "Movie",
          query,
          [],
          item.popularity
        )
      );
  }));
  return results.flat().filter((result) => result.rank < 3);
}

export async function GET(request) {
  const query = request.nextUrl.searchParams.get("q")?.trim().slice(0, 80) || "";
  if (!query) return NextResponse.json({ results: [] });

  const key = process.env.NEXT_PUBLIC_TMDB_API_KEY;
  const [tmdbResponse, aniListResponse] = await Promise.allSettled([
    key
      ? getTmdbResults(query, key)
      : Promise.reject(new Error("TMDB API key is not configured.")),
    getAniListResults(query),
  ]);

  const [popularTmdbResponse, popularAniListResponse] =
    normalizeTitle(query).length <= SHORT_QUERY_LENGTH
      ? await Promise.allSettled([
          key
            ? getPopularTmdbResults(query, key)
            : Promise.reject(new Error("TMDB API key is not configured.")),
          getPopularAniListResults(query),
        ])
      : [];

  if (tmdbResponse.status === "rejected") {
    console.error("TMDB anime autocomplete failed.", tmdbResponse.reason);
  }
  if (aniListResponse.status === "rejected") {
    console.error("AniList anime autocomplete failed.", aniListResponse.reason);
  }
  if (popularTmdbResponse?.status === "rejected") {
    console.error("TMDB popular anime autocomplete failed.", popularTmdbResponse.reason);
  }
  if (popularAniListResponse?.status === "rejected") {
    console.error("AniList popular anime autocomplete failed.", popularAniListResponse.reason);
  }

  const tmdbResults =
    tmdbResponse.status === "fulfilled"
      ? tmdbResponse.value.filter((result) => result.rank < 3)
      : [];
  const aniListResults =
    aniListResponse.status === "fulfilled" ? aniListResponse.value : [];
  const popularTmdbResults =
    popularTmdbResponse?.status === "fulfilled"
      ? popularTmdbResponse.value
      : [];
  const popularAniListResults =
    popularAniListResponse?.status === "fulfilled"
      ? popularAniListResponse.value
      : [];
  const allResults = [
    ...tmdbResults,
    ...aniListResults,
    ...popularTmdbResults,
    ...popularAniListResults,
  ];
  const deduplicated = new Map();
  for (const result of allResults) {
    const key = `${result.kind}-${normalizeTitle(result.title)}`;
    const existing = deduplicated.get(key);
    if (
      !existing ||
      (existing.source !== "tmdb" && result.source === "tmdb") ||
      (existing.source === result.source &&
        result.popularity > existing.popularity)
    ) {
      deduplicated.set(key, result);
    }
  }
  const results = [...deduplicated.values()]
    .sort((left, right) => left.rank - right.rank || right.popularity - left.popularity)
    .slice(0, RESULT_LIMIT)
    .map(({ rank, popularity, ...result }) => result);

  const hasAnySuccessfulSource =
    tmdbResponse.status === "fulfilled" ||
    aniListResponse.status === "fulfilled" ||
    popularTmdbResponse?.status === "fulfilled" ||
    popularAniListResponse?.status === "fulfilled";
  if (!hasAnySuccessfulSource) {
    return NextResponse.json(
      { error: "Anime search is temporarily unavailable." },
      { status: 502 }
    );
  }

  return NextResponse.json({ results });
}
