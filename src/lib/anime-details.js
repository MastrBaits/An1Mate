import axios from "axios";

const TMDB_API = "https://api.themoviedb.org/3";

export async function getAnimeDetails(id, type) {
  const key = process.env.NEXT_PUBLIC_TMDB_API_KEY;
  const endpoint = type === "tv" ? "tv" : "movie";
  const { data: media } = await axios.get(
    `${TMDB_API}/${endpoint}/${encodeURIComponent(id)}`,
    { params: { api_key: key } }
  );

  return { media };
}
