"use client";

import { useEffect, useState } from "react";
import {
  MY_LIST_UPDATED_EVENT,
  readMyList,
  writeMyList,
} from "./my-list-storage";

export default function AddToMyListButton({ item }) {
  const [isSaved, setIsSaved] = useState(false);
  const [saveError, setSaveError] = useState("");

  useEffect(() => {
    const updateSavedState = () => {
      setIsSaved(readMyList().some((savedItem) => savedItem.id === item.id));
    };
    updateSavedState();
    window.addEventListener(MY_LIST_UPDATED_EVENT, updateSavedState);
    window.addEventListener("storage", updateSavedState);

    return () => {
      window.removeEventListener(MY_LIST_UPDATED_EVENT, updateSavedState);
      window.removeEventListener("storage", updateSavedState);
    };
  }, [item.id]);

  function toggleSaved(event) {
    event.preventDefault();
    event.stopPropagation();
    setSaveError("");
    try {
      const list = readMyList();
      const updatedList = isSaved
        ? list.filter((savedItem) => savedItem.id !== item.id)
        : [...list, item];
      writeMyList(updatedList);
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
        aria-label={`${isSaved ? "Remove" : "Add"} ${item.title} ${isSaved ? "from" : "to"} My List`}
        aria-pressed={isSaved}
      >
        {isSaved ? "−" : "+"}
      </button>
      {saveError && <span className="poster-list-error" role="alert">{saveError}</span>}
    </>
  );
}
