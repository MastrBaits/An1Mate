const ANILIST_API = "https://graphql.anilist.co";

export const MANGA_GENRES = [
  "Action",
  "Adventure",
  "Comedy",
  "Drama",
  "Ecchi",
  "Fantasy",
  "Horror",
  "Mahou Shoujo",
  "Mecha",
  "Music",
  "Mystery",
  "Psychological",
  "Romance",
  "Sci-Fi",
  "Slice of Life",
  "Sports",
  "Supernatural",
  "Thriller",
];

const MANGA_CATALOG_QUERY = `
  query (
    $page: Int!,
    $search: String,
    $genre: String,
    $sort: [MediaSort!]
  ) {
    Page(page: $page, perPage: 24) {
      pageInfo {
        total
        lastPage
      }
      media(
        type: MANGA,
        format_in: [MANGA, ONE_SHOT],
        search: $search,
        genre: $genre,
        sort: $sort,
        isAdult: false
      ) {
        id
        format
        chapters
        volumes
        status
        averageScore
        startDate { year }
        coverImage { large }
        title { english romaji native }
      }
    }
  }
`;

const MANGA_DETAIL_QUERY = `
  query ($id: Int!) {
    Media(id: $id, type: MANGA) {
      id
      format
      chapters
      volumes
      status
      averageScore
      startDate { year }
      description(asHtml: false)
      genres
      coverImage { extraLarge large }
      title { english romaji native }
      isAdult
    }
  }
`;

async function queryAniList(query, variables) {
  const response = await fetch(ANILIST_API, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ query, variables }),
    next: { revalidate: 3600 },
  });

  if (!response.ok) {
    throw new Error(`AniList manga request failed with status ${response.status}.`);
  }

  const result = await response.json();
  if (result.errors?.length) {
    throw new Error("AniList could not load manga.");
  }
  return result.data;
}

export async function getAniListMangaPage({ page, search, genre, sort }) {
  const sortValues = {
    popularity: "POPULARITY_DESC",
    score: "SCORE_DESC",
    recent: "START_DATE_DESC",
  };
  const data = await queryAniList(MANGA_CATALOG_QUERY, {
    page,
    search: search || null,
    genre: genre || null,
    sort: [sortValues[sort] || sortValues.popularity],
  });

  return data.Page;
}

export async function getAniListMangaById(id) {
  if (!/^\d+$/.test(String(id)) || Number(id) <= 0) return null;
  const data = await queryAniList(MANGA_DETAIL_QUERY, { id: Number(id) });
  return data.Media;
}
