const ANILIST_API = "https://graphql.anilist.co";

const SEARCH_QUERY = `
  query ($title: String!, $originalTitle: String!) {
    primary: Media(search: $title, type: ANIME) {
      id
      idMal
      format
      seasonYear
      episodes
      description(asHtml: false)
      averageScore
      duration
      genres
      synonyms
      title { english romaji native }
    }
    original: Media(search: $originalTitle, type: ANIME) {
      id
      idMal
      format
      seasonYear
      episodes
      description(asHtml: false)
      averageScore
      duration
      genres
      synonyms
      title { english romaji native }
    }
  }
`;

const RELATIONS_QUERY = `
  query ($id: Int!) {
    Media(id: $id, type: ANIME) {
      relations {
        edges {
          relationType
          node {
            id
            idMal
            type
            format
            seasonYear
            episodes
          }
        }
      }
    }
  }
`;

function normalizeTitle(title) {
  return title
    .normalize("NFKD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, "");
}

async function queryAniList(query, variables) {
  const response = await fetch(ANILIST_API, {
    method: "POST",
<<<<<<< HEAD
    headers: { "Content-Type": "application/json", Accept: "application/json" },
=======
   headers: { "Content-Type": "application/json", Accept: "application/json", "User-Agent": "An1Mate/1.0" },   
>>>>>>> e5d275f (first commit)
    body: JSON.stringify({ query, variables }),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`AniList lookup failed with status ${response.status}.`);
  }

  const result = await response.json();
  if (result.errors?.length) {
    throw new Error("AniList could not resolve this anime.");
  }
  return result.data;
}

function matchesTitle(media, titles) {
  if (!media) return false;
  const candidateTitles = [
    ...Object.values(media.title || {}).filter(Boolean),
    ...(media.synonyms || []),
  ];
  return candidateTitles.some((title) =>
    titles.some((expected) => normalizeTitle(title) === normalizeTitle(expected))
  );
}

export async function findAniListDetails(titles, kind) {
  const usableTitles = [...new Set(titles.filter(Boolean))];
  if (!usableTitles.length) return null;

  const searchTitles = [usableTitles[0], usableTitles[1] || usableTitles[0]];
  const searchResult = await queryAniList(SEARCH_QUERY, {
    title: searchTitles[0],
    originalTitle: searchTitles[1],
  });
  const allowedFormats =
    kind === "movie" ? ["MOVIE"] : ["TV", "TV_SHORT", "ONA", "OVA"];
  const media = [searchResult.primary, searchResult.original].find(
    (item) =>
      matchesTitle(item, usableTitles) && allowedFormats.includes(item.format)
  );
  return media || null;
}

export async function findAniListIdForSeason({
  titles,
  season,
  seasonYear,
}) {
  const usableTitles = [...new Set(titles.filter(Boolean))];
  if (!usableTitles.length) return null;

  const searchTitles = [usableTitles[0], usableTitles[1] || usableTitles[0]];
  const searchResult = await queryAniList(SEARCH_QUERY, {
    title: searchTitles[0],
    originalTitle: searchTitles[1],
  });
  const media = [searchResult.primary, searchResult.original].find((item) =>
    matchesTitle(item, usableTitles) &&
    ["TV", "TV_SHORT", "ONA"].includes(item.format)
  );
  if (!media) return null;

  let current = media;
  for (let currentSeason = 1; currentSeason < Number(season); currentSeason += 1) {
    const relations = await queryAniList(RELATIONS_QUERY, { id: current.id });
    const sequels = relations.Media.relations.edges
      .filter(
        ({ relationType, node }) =>
          relationType === "SEQUEL" &&
          node.type === "ANIME" &&
          ["TV", "TV_SHORT", "ONA"].includes(node.format)
      )
      .map(({ node }) => node);

    if (!sequels.length) return null;
    const matchingYear = seasonYear
      ? sequels.filter((sequel) => sequel.seasonYear === seasonYear)
      : [];
    if (matchingYear.length === 1) {
      current = matchingYear[0];
    } else if (sequels.length === 1) {
      current = sequels[0];
    } else {
      return null;
    }
  }

  return {
    anilistId: current.id,
    malId: current.idMal,
    episodeCount: current.episodes,
  };
}

export async function findAniListIdForMovie(titles) {
  const usableTitles = [...new Set(titles.filter(Boolean))];
  if (!usableTitles.length) return null;

  const searchTitles = [usableTitles[0], usableTitles[1] || usableTitles[0]];
  const searchResult = await queryAniList(SEARCH_QUERY, {
    title: searchTitles[0],
    originalTitle: searchTitles[1],
  });
  const media = [searchResult.primary, searchResult.original].find(
    (item) => matchesTitle(item, usableTitles) && item.format === "MOVIE"
  );
  return media
    ? { anilistId: media.id, malId: media.idMal }
    : null;
}
