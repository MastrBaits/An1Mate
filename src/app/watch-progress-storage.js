export const WATCH_PROGRESS_EVENT = "animate-watch-progress";
const GUEST_STORAGE_PREFIX = "animate:watch-progress:";

export function getWatchProgressStorageKey(userId, showId) {
  return userId
    ? `animate:profile:${userId}:watch-progress:${showId}`
    : `${GUEST_STORAGE_PREFIX}${showId}`;
}

export function parseProgress(raw) {
  if (!raw) return { last: null, watched: {} };

  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error("Saved anime progress has an invalid format.");
    }

    const lastSeason = Number(parsed.last?.season);
    const lastEpisode = Number(parsed.last?.episode);
    const watched = {};
    if (parsed.watched && typeof parsed.watched === "object") {
      for (const [season, episodes] of Object.entries(parsed.watched)) {
        const validEpisodes = Array.isArray(episodes)
          ? episodes
              .map(Number)
              .filter((episode) => Number.isInteger(episode) && episode > 0)
          : [];
        watched[season] = [...new Set(validEpisodes)];
      }
    }

    return {
      last:
        Number.isInteger(lastSeason) &&
        lastSeason > 0 &&
        Number.isInteger(lastEpisode) &&
        lastEpisode > 0
          ? { season: lastSeason, episode: lastEpisode }
          : null,
      watched,
      chapter:
        Number.isInteger(Number(parsed.chapter)) && Number(parsed.chapter) > 0
          ? Number(parsed.chapter)
          : undefined,
      title: typeof parsed.title === "string" ? parsed.title : undefined,
      poster: typeof parsed.poster === "string" ? parsed.poster : undefined,
      updatedAt:
        typeof parsed.updatedAt === "string" ? parsed.updatedAt : undefined,
    };
  } catch (error) {
    console.warn("Could not parse saved anime progress.", error);
    return { last: null, watched: {} };
  }
}

export function getWatchProgressSnapshot(key) {
  try {
    return window.localStorage.getItem(key) || "";
  } catch (error) {
    console.warn("Could not read saved anime progress.", error);
    return "";
  }
}

export function subscribeToWatchProgress(key, callback) {
  const handleStorage = (event) => {
    if (!event.key || event.key === key) callback();
  };
  window.addEventListener("storage", handleStorage);
  window.addEventListener(WATCH_PROGRESS_EVENT, callback);

  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(WATCH_PROGRESS_EVENT, callback);
  };
}

export function writeWatchProgress(showId, progress, userId = null) {
  const key = getWatchProgressStorageKey(userId, showId);
  const savedProgress = { ...progress, updatedAt: new Date().toISOString() };

  try {
    window.localStorage.setItem(key, JSON.stringify(savedProgress));
  } catch (error) {
    console.error("Could not save anime watch progress.", error);
    throw error;
  }

  window.dispatchEvent(
    new CustomEvent(WATCH_PROGRESS_EVENT, {
      detail: { userId, showId: String(showId), progress: savedProgress },
    })
  );
}

export function readStoredWatchProgress(userId = null) {
  const prefix = userId
    ? `animate:profile:${userId}:watch-progress:`
    : GUEST_STORAGE_PREFIX;
  const entries = [];

  try {
    for (let index = 0; index < window.localStorage.length; index += 1) {
      const key = window.localStorage.key(index);
      if (!key || !key.startsWith(prefix)) continue;

      const progress = parseProgress(window.localStorage.getItem(key));
      entries.push({
        media_id: key.slice(prefix.length),
        progress,
      });
    }
  } catch (error) {
    console.error("Could not read stored anime watch progress.", error);
    throw error;
  }

  return entries;
}

export function cacheWatchProgress(mediaId, progress, userId) {
  const key = getWatchProgressStorageKey(userId, mediaId);

  try {
    window.localStorage.setItem(key, JSON.stringify(progress));
  } catch (error) {
    console.error("Could not cache anime watch progress.", error);
    throw error;
  }
}

export function replaceCachedWatchProgress(rows, userId) {
  const prefix = `animate:profile:${userId}:watch-progress:`;

  try {
    for (let index = window.localStorage.length - 1; index >= 0; index -= 1) {
      const key = window.localStorage.key(index);
      if (key?.startsWith(prefix)) window.localStorage.removeItem(key);
    }
    for (const row of rows) {
      cacheWatchProgress(row.media_id, row.progress, userId);
    }
  } catch (error) {
    console.error("Could not update cached anime watch progress.", error);
    throw error;
  }
}
