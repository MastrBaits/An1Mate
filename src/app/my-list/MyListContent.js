"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import AddToMyListButton from "../AddToMyListButton";
import { useProfile } from "../ProfileProvider";
import {
  MY_LIST_UPDATED_EVENT,
  readMyList,
} from "../my-list-storage";

export default function MyListContent() {
  const [items, setItems] = useState([]);
  const { user, loading: profileLoading } = useProfile();
  const userId = user?.id || null;

  useEffect(() => {
    if (profileLoading) return undefined;

    const updateItems = () => setItems(readMyList(userId));
    updateItems();
    window.addEventListener(MY_LIST_UPDATED_EVENT, updateItems);
    window.addEventListener("storage", updateItems);

    return () => {
      window.removeEventListener(MY_LIST_UPDATED_EVENT, updateItems);
      window.removeEventListener("storage", updateItems);
    };
  }, [profileLoading, userId]);

  const mangaItems = items.filter((item) => item.mediaType === "manga");
  const animeItems = items.filter((item) => item.mediaType !== "manga");

  function renderItems(sectionItems) {
    return (
      <div className="poster-grid">
        {sectionItems.map((item) => (
          <article className="poster-card" key={item.id}>
            <Link className="poster-card-link" href={item.href}>
              <div className="poster-art">
                {item.poster ? (
                  <Image
                    src={item.poster}
                    alt={`${item.title} poster`}
                    width={342}
                    height={513}
                    sizes="(max-width: 640px) 42vw, (max-width: 1000px) 22vw, 190px"
                    unoptimized
                  />
                ) : (
                  <div className="anilist-poster-placeholder" aria-hidden="true">
                    {item.title.slice(0, 1)}
                  </div>
                )}
              </div>
              <div className="poster-title">{item.title}</div>
              <div className="poster-meta">
                <span>{item.year || "Anime"}</span>
                <span className="poster-meta-dot" aria-hidden="true">·</span>
                <span>{item.format}</span>
              </div>
            </Link>
            <AddToMyListButton item={item} />
          </article>
        ))}
      </div>
    );
  }

  return (
    <main className="site-shell my-list-shell">
      <section className="catalog-section" aria-labelledby="my-list-title">
        <div className="section-heading">
          <div>
            <span className="section-eyebrow">SAVED FOR LATER</span>
            <h1 id="my-list-title">My List</h1>
          </div>
          <Link className="section-more-link" href="/anime">Browse all anime <span aria-hidden="true">→</span></Link>
        </div>
        {profileLoading ? (
          <div className="empty-state"><p>Loading your profile list…</p></div>
        ) : items.length ? (
          <div className="my-list-sections">
            <section className="catalog-section" aria-labelledby="my-list-anime-title">
              <div className="section-heading">
                <div>
                  <span className="section-eyebrow">YOUR SAVED SHOWS</span>
                  <h2 id="my-list-anime-title">Anime</h2>
                </div>
              </div>
              {animeItems.length > 0 ? (
                renderItems(animeItems)
              ) : (
                <div className="empty-state">
                  <p>No anime saved yet.</p>
                  <Link href="/anime">Browse anime</Link>
                </div>
              )}
            </section>
            <section className="catalog-section" aria-labelledby="my-list-manga-title">
              <div className="section-heading">
                <div>
                  <span className="section-eyebrow">YOUR SAVED TITLES</span>
                  <h2 id="my-list-manga-title">Manga</h2>
                </div>
              </div>
              {mangaItems.length > 0 ? (
                renderItems(mangaItems)
              ) : (
                <div className="empty-state">
                  <p>No manga saved yet.</p>
                  <Link href="/manga">Browse manga</Link>
                </div>
              )}
            </section>
          </div>
        ) : (
          <div className="empty-state">
            <span aria-hidden="true">＋</span>
            <p>Your list is empty. Add anime or manga with the + button on any poster.</p>
            <Link href="/">Explore popular anime</Link>
            <Link href="/manga">Browse manga</Link>
          </div>
        )}
      </section>
    </main>
  );
}
