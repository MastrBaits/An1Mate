const ANIMATION_GENRE_ID = 16;

export function isAnime(item) {
  const genreIds = item.genre_ids ?? item.genres?.map((genre) => genre.id) ?? [];

  return item.original_language === "ja" && genreIds.includes(ANIMATION_GENRE_ID);
}
