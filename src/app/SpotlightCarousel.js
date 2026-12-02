"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import AddToMyListButton from "./AddToMyListButton";

export default function SpotlightCarousel({ slides }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [previousSlide, setPreviousSlide] = useState(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const activeSlide = slides?.[activeIndex];

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePreference = () => setReducedMotion(mediaQuery.matches);

    updatePreference();
    mediaQuery.addEventListener("change", updatePreference);
    return () => mediaQuery.removeEventListener("change", updatePreference);
  }, []);

  useEffect(() => {
    if (!slides?.length || slides.length < 2 || reducedMotion || isPaused) {
      return undefined;
    }

    const timeout = window.setTimeout(() => {
      setPreviousSlide(slides[activeIndex]);
      setActiveIndex((index) => (index + 1) % slides.length);
    }, 6500);

    return () => window.clearTimeout(timeout);
  }, [activeIndex, reducedMotion, slides, isPaused]);

  useEffect(() => {
    if (!previousSlide) return undefined;

    const timeout = window.setTimeout(() => setPreviousSlide(null), 1100);
    return () => window.clearTimeout(timeout);
  }, [previousSlide]);

  function showSlide(index) {
    if (index === activeIndex) return;
    setPreviousSlide(slides[activeIndex]);
    setActiveIndex(index);
  }

  function handleKeyDown(event) {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      showPrevious();
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      showNext();
    } else if (event.key === "Home") {
      event.preventDefault();
      showSlide(0);
    } else if (event.key === "End") {
      event.preventDefault();
      showSlide(slides.length - 1);
    }
  }

  if (!activeSlide) return null;

  return (
    <section
      className="spotlight"
      aria-label={`Featured anime ${activeIndex + 1} of ${slides.length}`}
      aria-roledescription="carousel"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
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
        <div className="spotlight-kicker">
          <span className="live-dot" aria-hidden="true" />
          Featured today
        </div>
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
