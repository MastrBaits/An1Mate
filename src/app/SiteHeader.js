"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import ProfileMenu from "./ProfileMenu";
import SearchBar from "./SearchBar";

export default function SiteHeader() {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const isBrowse =
    pathname === "/anime" ||
    pathname.startsWith("/anime/") ||
    pathname.startsWith("/tv/") ||
    pathname.startsWith("/movie/") ||
    pathname.startsWith("/watch/");
  const isMyList = pathname === "/my-list";
  const isLeaderboard = pathname === "/leaderboard";

  return (
    <div className="site-shell site-header-shell home-shell">
      <header className="topbar">
        <Link className="brand" href="/" aria-label="An1Mate home">
          <Image
            className="brand-logo"
            src="/an1mate-mark.png"
            alt=""
            width={36}
            height={36}
            priority
          />
          <span className="brand-wordmark">An1Mate</span>
        </Link>
        <nav className="home-primary-nav" aria-label="Main navigation">
          <Link
            className={isHome ? "home-primary-nav-active" : undefined}
            href="/"
            aria-current={isHome ? "page" : undefined}
          >
            Home
          </Link>
          <Link
            className={isBrowse ? "home-primary-nav-active" : undefined}
            href="/anime"
            aria-current={isBrowse ? "page" : undefined}
          >
            Browse
          </Link>
          <Link href="/anime?type=movie">Movies</Link>
          <Link
            className={isMyList ? "home-primary-nav-active" : undefined}
            href="/my-list"
            aria-current={isMyList ? "page" : undefined}
          >
            My List
          </Link>
          <Link
            className={isLeaderboard ? "home-primary-nav-active" : undefined}
            href="/leaderboard"
            aria-current={isLeaderboard ? "page" : undefined}
          >
            Leaderboard
          </Link>
        </nav>
        <SearchBar />
        <div className="topbar-actions">
          <Link className="topbar-link my-list-link" href="/my-list">
            My List
          </Link>
          <Link className="topbar-link" href="/anime">
            Browse all anime <span aria-hidden="true">→</span>
          </Link>
          <ProfileMenu />
        </div>
      </header>
    </div>
  );
}
