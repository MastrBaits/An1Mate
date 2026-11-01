"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import AddToMyListButton from "./AddToMyListButton";

export default function SpotlightCarousel({ slides }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [previousSlide, setPreviousSlide] = useState(null);
  const activeSlide = slides[activeIndex];

  useEffect(() => {
    if (slides.length < 2) {
      return undefined;
    }

    const timeout = window.setTimeout(() => {
      setPreviousSlide(slides[activeIndex]);
      setActiveIndex((index) => (index + 1) % slides.length);
    }, 7000);

    return () => window.clearTimeout(timeout);
  }, [activeIndex, slides]);

  useEffect(() => {
    if (!previousSlide) return undefined;

    const timeout = window.setTimeout(() => setPreviousSlide(null), 1100);
    return () => window.clearTimeout(timeout);
  }, [previousSlide]);

  return (
    <section
      className="spotlight"
      aria-label={`Featured anime ${activeIndex + 1} of ${slides.length}`}
      aria-roledescription="carousel"
    >
      {previousSlide?.backdrop && (
        <div
          className="spotlight-backdrop spotlight-backdrop-previous"
          key={`previous-${previousSlide.id}`}
          style={{ backgroundImage: `url("${previousSlide.backdrop}")` }}
          aria-hidden="true"
        />
      )}
      {activeSlide.backdrop && (
        <div
          className="spotlight-backdrop spotlight-backdrop-active"
          key={`active-${activeSlide.id}`}
          style={{ backgroundImage: `url("${activeSlide.backdrop}")` }}
          aria-hidden="true"
        />
      )}
      <div className="spotlight-content" key={activeSlide.id}>
        <h1>{activeSlide.title}</h1>
        <div className="spotlight-meta" aria-label="Anime details">
          {activeSlide.rating > 0 && (
            <span className="spotlight-rating">
              <span aria-hidden="true">★</span> {activeSlide.rating.toFixed(1)}
            </span>
          )}
          {activeSlide.year && <span>{activeSlide.year}</span>}
          <span>TV</span>
          {activeSlide.genres.map((genre) => <span key={genre}>{genre}</span>)}
        </div>
        <p>{activeSlide.overview}</p>
        <div className="spotlight-actions">
          <Link className="button-primary" href={activeSlide.watchHref || activeSlide.href}>
            <span aria-hidden="true">▶</span> Play
          </Link>
          <span className="spotlight-list-action">
            <AddToMyListButton
              item={{
                id: `tmdb-tv-${activeSlide.id}`,
                title: activeSlide.title,
                year: activeSlide.year,
                format: "Series",
                poster: activeSlide.poster,
                href: activeSlide.href,
              }}
            />
          </span>
          <Link
            className="spotlight-info-button"
            href={activeSlide.href}
            aria-label={`More information about ${activeSlide.title}`}
          >
            <span aria-hidden="true">i</span>
          </Link>
          <a className="spotlight-explore-link" href="#series">
            Explore anime <span aria-hidden="true">↓</span>
          </a>
        </div>
      </div>
    </section>
  );
}
