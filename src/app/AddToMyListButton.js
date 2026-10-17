"use client";

import { useEffect, useState } from "react";
import { useProfile } from "./ProfileProvider";
import {
  MY_LIST_UPDATED_EVENT,
  readMyList,
  writeMyList,
} from "./my-list-storage";

export default function AddToMyListButton({ item }) {
  const [isSaved, setIsSaved] = useState(false);
  const [saveError, setSaveError] = useState("");
  const { user, loading: profileLoading } = useProfile();
  const userId = user?.id || null;

  useEffect(() => {
    const updateSavedState = () => {
      setIsSaved(
        readMyList(userId).some((savedItem) => savedItem.id === item.id)
      );
    };
    if (profileLoading) return undefined;
    updateSavedState();
    window.addEventListener(MY_LIST_UPDATED_EVENT, updateSavedState);
    window.addEventListener("storage", updateSavedState);

    return () => {
      window.removeEventListener(MY_LIST_UPDATED_EVENT, updateSavedState);
      window.removeEventListener("storage", updateSavedState);
    };
  }, [item.id, profileLoading, userId]);

  function toggleSaved(event) {
    event.preventDefault();
    event.stopPropagation();
    if (profileLoading) return;
    setSaveError("");
    try {
      const list = readMyList(userId);
      const updatedList = isSaved
        ? list.filter((savedItem) => savedItem.id !== item.id)
        : [...list, item];
      writeMyList(updatedList, userId);
      setIsSaved(!isSaved);
    } catch {
      setSaveError("Could not update My List. Check your browser storage settings.");
    }
  }

  return (
    <>
      <button
        className={`poster-list-button${isSaved ? " poster-list-button-saved" : ""}`}
        type="button"
        onClick={toggleSaved}
        disabled={profileLoading}
        aria-label={`${isSaved ? "Remove" : "Add"} ${item.title} ${isSaved ? "from" : "to"} My List`}
        aria-pressed={isSaved}
      >
        {isSaved ? "−" : "+"}
      </button>
      {saveError && <span className="poster-list-error" role="alert">{saveError}</span>}
    </>
  );
}
