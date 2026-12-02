const ANILIST_API = "https://graphql.anilist.co";
export const ANILIST_GENRES = [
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

const CATALOG_QUERY = `
  query (
    $page: Int!,
    $formats: [MediaFormat!],
    $genre: String,
    $sort: [MediaSort!]
  ) {
    Page(page: $page, perPage: 32) {
      pageInfo {
        total
        currentPage
        lastPage
      }
      media(
        type: ANIME,
        format_in: $formats,
        genre: $genre,
        sort: $sort,
        isAdult: false
      ) {
        id
        format
        episodes
        seasonYear
        averageScore
        coverImage { large }
        title { english romaji native }
      }
    }
  }
`;

const DETAIL_QUERY = `
  query ($id: Int!) {
    Media(id: $id, type: ANIME) {
      id
      idMal
      format
      episodes
      seasonYear
      averageScore
      duration
      isAdult
      description(asHtml: false)
      genres
      coverImage { extraLarge large }
      title { english romaji native }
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
    throw new Error(`AniList catalog request failed with status ${response.status}.`);
  }

  const result = await response.json();
  if (result.errors?.length) {
    throw new Error("AniList could not load the anime catalog.");
  }
  return result.data;
}

export async function getAniListCatalogPage({
  page,
  type,
  genre,
  sort,
}) {
  const formats =
    type === "movie"
      ? ["MOVIE"]
      : ["TV", "TV_SHORT", "ONA", "OVA", "SPECIAL"];
  const sortValues = {
    popularity: "POPULARITY_DESC",
    score: "SCORE_DESC",
    recent: "START_DATE_DESC",
  };
  const data = await queryAniList(CATALOG_QUERY, {
    page,
    formats,
    genre: genre || null,
    sort: [sortValues[sort] || sortValues.popularity],
  });

  return data.Page;
}

export async function getAniListMediaById(id) {
  if (!/^\d+$/.test(String(id)) || Number(id) <= 0) return null;
  const data = await queryAniList(DETAIL_QUERY, { id: Number(id) });
  return data.Media;
}
