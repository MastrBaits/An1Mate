export const MY_LIST_STORAGE_KEY = "animate-my-list";
export const MY_LIST_UPDATED_EVENT = "animate-my-list-updated";

export function readMyList() {
  try {
    const saved = window.localStorage.getItem(MY_LIST_STORAGE_KEY);
    const items = saved ? JSON.parse(saved) : [];
    return Array.isArray(items) ? items : [];
  } catch (error) {
    console.error("Could not read My List from local storage.", error);
    return [];
  }
}

export function writeMyList(items) {
  try {
    window.localStorage.setItem(MY_LIST_STORAGE_KEY, JSON.stringify(items));
    window.dispatchEvent(new Event(MY_LIST_UPDATED_EVENT));
  } catch (error) {
    console.error("Could not save My List to local storage.", error);
    throw error;
  }
}
