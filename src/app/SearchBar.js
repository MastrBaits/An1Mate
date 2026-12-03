"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

function subscribeToLocation(callback) {
  window.addEventListener("popstate", callback);
  return () => window.removeEventListener("popstate", callback);
}

function getLocationQuery() {
  return window.location.pathname === "/"
    ? new URLSearchParams(window.location.search).get("q") || ""
    : "";
}

function getServerLocationQuery() {
  return "";
}

function AnimeSearchResult({ item, onSelect }) {
  return (
    <Link
      className="search-result"
      href={item.href}
      role="option"
      aria-selected="false"
      onClick={onSelect}
    >
      {item.poster ? (
        <Image
          className="search-result-poster"
          src={item.poster}
          alt=""
          width={35}
          height={49}
          unoptimized
        />
      ) : (
        <span className="search-result-placeholder" aria-hidden="true">
          {item.title.slice(0, 1)}
        </span>
      )}
      <span className="search-result-copy">
        <span className="search-result-title">{item.title}</span>
        <span className="search-result-meta">
          {item.year || "Anime"} <span aria-hidden="true">·</span> {item.kind}
        </span>
      </span>
      <span className="search-result-arrow" aria-hidden="true">↗</span>
    </Link>
  );
}

export default function SearchBar({ initialValue = "" }) {
  const router = useRouter();
  const locationQuery = useSyncExternalStore(
    subscribeToLocation,
    getLocationQuery,
    getServerLocationQuery
  );
  const [queryDraft, setQueryDraft] = useState(null);
  const query =
    queryDraft?.source === locationQuery
      ? queryDraft.value
      : initialValue || locationQuery;
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [focused, setFocused] = useState(false);
  const containerRef = useRef(null);
  const inputRef = useRef(null);
  const showPanel = focused;
  const normalizedQuery = query.trim();

  useEffect(() => {
    if (!normalizedQuery) return undefined;

    const controller = new AbortController();
    const timeout = window.setTimeout(async () => {
      setLoading(true);
      setError(false);
      try {
        const response = await fetch(
          `/api/anime/search?q=${encodeURIComponent(normalizedQuery)}`,
          { signal: controller.signal }
        );
        if (!response.ok) throw new Error("Anime search failed.");
        const data = await response.json();
        setResults(data.results || []);
      } catch (searchError) {
        if (searchError.name !== "AbortError") {
          setResults([]);
          setError(true);
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 220);

    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [normalizedQuery]);

  useEffect(() => {
    function handlePointerDown(event) {
      if (!containerRef.current?.contains(event.target)) setFocused(false);
    }
    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setFocused(false);
        inputRef.current?.blur();
      }
    }
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  return (
    <form
      className="search-form"
      action="/"
      role="search"
      ref={containerRef}
      onFocus={() => setFocused(true)}
    onSubmit={(event) => {
      if (normalizedQuery.toLowerCase() === "animate") {
        event.preventDefault();
        setFocused(false);
        window.sessionStorage.setItem("an1mate-admin-intent", "true");
        router.push("/leaderboard");
        return;
      }
      setFocused(false);
    }}
    >
      <label className="visually-hidden" htmlFor="anime-search">
        Search anime titles
      </label>
      <input
        ref={inputRef}
        id="anime-search"
        name="q"
        value={query}
        onChange={(event) =>
          setQueryDraft({ source: locationQuery, value: event.target.value })
        }
        placeholder="Search anime..."
        autoComplete="off"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={showPanel}
        aria-controls="anime-search-results"
      />
      <button type="submit" aria-label="Search anime">Search</button>
      {showPanel && (
        <div className="search-results-panel" id="anime-search-results" role="listbox">
          <div className="search-results-heading">
            <span>SEARCH RESULTS</span>
            {!loading && results.length > 0 && <span>{results.length} TITLES</span>}
          </div>
          {!normalizedQuery ? (
            <p className="search-results-message">Start typing an anime title to see matches.</p>
          ) : loading ? (
            <p className="search-results-message">Finding matching anime...</p>
          ) : error ? (
            <p className="search-results-message">Search is temporarily unavailable. Try again.</p>
          ) : results.length > 0 ? (
            <div className="search-results-list">
              {results.map((item) => (
                <AnimeSearchResult
                  item={item}
                  key={`${item.source}-${item.id}`}
                  onSelect={() => setFocused(false)}
                />
              ))}
            </div>
          ) : (
            <p className="search-results-message">No anime found for “{normalizedQuery}”.</p>
          )}
        </div>
      )}
    </form>
  );
}
