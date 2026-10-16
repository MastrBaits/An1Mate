"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

export default function SpotlightCarousel({ slides }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const activeSlide = slides[activeIndex];

  useEffect(() => {
    if (slides.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return undefined;
    }

    const interval = window.setInterval(() => {
      setActiveIndex((index) => (index + 1) % slides.length);
    }, 7000);

    return () => window.clearInterval(interval);
  }, [slides.length]);

  function showPrevious() {
    setActiveIndex((index) => (index - 1 + slides.length) % slides.length);
  }

  function showNext() {
    setActiveIndex((index) => (index + 1) % slides.length);
  }

  return (
    <section
      className="spotlight"
      style={
        activeSlide.backdrop
          ? { "--spotlight-image": `url("${activeSlide.backdrop}")` }
          : undefined
      }
      aria-label="Featured anime"
      aria-roledescription="carousel"
    >
      <svg className="spotlight-frame" viewBox="0 0 1000 340" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <clipPath id="spotlight-banner-clip" clipPathUnits="objectBoundingBox">
            <path d="M.048 .059 H.952 C.936 .159 .931 .244 .937 .341 C.944 .45 .963 .541 .964 .638 C.966 .756 .95 .859 .929 .903 C.918 .926 .903 .941 .883 .941 H.117 C.097 .926 .082 .903 .071 .903 C.05 .859 .034 .756 .036 .638 C.037 .541 .056 .45 .063 .341 C.069 .244 .064 .159 .048 .059 Z" />
          </clipPath>
          <linearGradient id="spotlight-outline-gradient" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="color-mix(in srgb, var(--theme-accent) 65%, white)" />
            <stop offset="0.2" stopColor="var(--theme-accent)" />
            <stop offset="0.5" stopColor="color-mix(in srgb, var(--theme-accent) 80%, white)" />
            <stop offset="0.8" stopColor="var(--theme-accent)" />
            <stop offset="1" stopColor="color-mix(in srgb, var(--theme-accent) 65%, white)" />
          </linearGradient>
          <filter id="spotlight-red-blur" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="7" />
          </filter>
        </defs>
        <path
          className="spotlight-frame-glow"
          d="M42 5 H958 C974 5 985 12 989 25 C966 56 957 84 962 117 C967 153 988 183 990 218 C993 260 977 300 952 319 C938 330 920 335 895 335 H105 C80 335 62 330 48 319 C23 300 7 260 10 218 C12 183 33 153 38 117 C43 84 34 56 11 25 C15 12 26 5 42 5 Z"
        />
        <path
          className="spotlight-frame-outline"
          d="M42 5 H958 C974 5 985 12 989 25 C966 56 957 84 962 117 C967 153 988 183 990 218 C993 260 977 300 952 319 C938 330 920 335 895 335 H105 C80 335 62 330 48 319 C23 300 7 260 10 218 C12 183 33 153 38 117 C43 84 34 56 11 25 C15 12 26 5 42 5 Z"
        />
        <path
          className="spotlight-frame-inner"
          d="M48 20 H952 C936 54 931 83 937 116 C944 153 963 184 964 217 C966 257 950 292 929 307 C918 315 903 320 883 320 H117 C97 320 82 315 71 307 C50 292 34 257 36 217 C37 184 56 153 63 116 C69 83 64 54 48 20 Z"
        />
      </svg>
      <div className="spotlight-content" key={activeSlide.id}>
        <span className="spotlight-kicker">
          <span className="live-dot" />
          {activeSlide.hasNewSeason ? "NEW SEASON AIRING" : "POPULAR ANIME"}
        </span>
        <h1>{activeSlide.title}</h1>
        <p>{activeSlide.overview}</p>
        <div className="spotlight-actions">
          <Link className="button-primary" href={activeSlide.href}>
            <span aria-hidden="true">▶</span> Start watching
          </Link>
          <a className="button-secondary" href="#series">
            Explore series <span aria-hidden="true">↓</span>
          </a>
        </div>
      </div>
      <div className="spotlight-index" aria-label="Featured anime controls">
        <div className="spotlight-controls">
          <button type="button" onClick={showPrevious} aria-label="Previous featured anime">‹</button>
          <span>{String(activeIndex + 1).padStart(2, "0")} / {String(slides.length).padStart(2, "0")}</span>
          <button type="button" onClick={showNext} aria-label="Next featured anime">›</button>
        </div>
        <div className="spotlight-dots" aria-label="Choose featured anime">
          {slides.map((slide, index) => (
            <button
              key={slide.id}
              type="button"
              className={index === activeIndex ? "spotlight-dot spotlight-dot-active" : "spotlight-dot"}
              aria-label={`Show ${slide.title}`}
              aria-current={index === activeIndex ? "true" : undefined}
              onClick={() => setActiveIndex(index)}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
