const GUEST_MY_LIST_STORAGE_KEY = "animate-my-list";
export const MY_LIST_UPDATED_EVENT = "animate-my-list-updated";

export function getMyListStorageKey(userId = null) {
  return userId
    ? `animate:profile:${userId}:my-list`
    : GUEST_MY_LIST_STORAGE_KEY;
}

export function readMyList(userId = null) {
  try {
    const saved = window.localStorage.getItem(getMyListStorageKey(userId));
    const items = saved ? JSON.parse(saved) : [];
    return Array.isArray(items) ? items : [];
  } catch (error) {
    console.error("Could not read My List from local storage.", error);
    return [];
  }
}

export function writeMyList(items, userId = null, { dispatch = true } = {}) {
  try {
    window.localStorage.setItem(
      getMyListStorageKey(userId),
      JSON.stringify(items)
    );
    if (dispatch) {
      window.dispatchEvent(
        new CustomEvent(MY_LIST_UPDATED_EVENT, {
          detail: { userId, items },
        })
      );
    }
  } catch (error) {
    console.error("Could not save My List to local storage.", error);
    throw error;
  }
}
