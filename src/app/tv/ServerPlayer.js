"use client";

import { useState } from "react";
import {
  getAnimeServers,
  getTmdbFallbackServers,
} from "@/lib/anime-player";
import EpisodeXpClaim from "./EpisodeXpClaim";

export default function ServerPlayer({
  showId,
  season,
  episode,
  animeId,
  animeLookupError,
}) {
  const [activeServer, setActiveServer] = useState(0);
  const [audio, setAudio] = useState("sub");
  const servers = animeId
    ? getAnimeServers({ ...animeId, episode, audio })
    : getTmdbFallbackServers({
        id: showId,
        type: "tv",
        season,
        episode,
      });
  const activeIndex = Math.min(activeServer, Math.max(servers.length - 1, 0));
  const src = servers[activeIndex]?.url;

  return (
    <>
      {src && (
        <div className="player-frame">
          <iframe
            key={src}
            src={src}
            title={`Anime series player — ${servers[activeIndex].name}`}
            allowFullScreen
            allow="autoplay; fullscreen; picture-in-picture"
            referrerPolicy="no-referrer"
          />
        </div>
      )}

      <div className="player-controls-panel">
        <div className="audio-picker">
          <span className="audio-label">Audio</span>
          <div role="group" aria-label="Choose audio language" className="audio-options">
            {["sub", "dub"].map((mode) => (
              <button
                type="button"
                key={mode}
                onClick={() => {
                  setAudio(mode);
                  if (animeId) setActiveServer(0);
                }}
                disabled={!animeId}
                aria-pressed={audio === mode}
                className={`server-option${audio === mode ? " server-option-active" : ""}`}
              >
                {mode === "sub" ? "Sub" : "Dub"}
              </button>
            ))}
          </div>
          <span className="audio-note">
            {animeId
              ? "Each server uses the selected Sub/Dub option; English audio depends on availability."
              : "Sub/Dub switching is unavailable on the fallback players."}
          </span>
        </div>

        {servers.length > 0 && (
          <details className="server-picker">
            <summary>Servers · {servers[activeIndex].name}</summary>
            <div
              role="group"
              aria-label="Choose a streaming server"
              className="server-list"
            >
              {servers.map((server, index) => (
                <button
                  key={server.name}
                  type="button"
                  onClick={() => setActiveServer(index)}
                  aria-pressed={activeIndex === index}
                  className={`server-option${activeIndex === index ? " server-option-active" : ""}`}
                >
                  {server.name}
                </button>
              ))}
            </div>
          </details>
        )}
        <p className="server-notice">
          Streaming servers are third-party services. Some show pop-up ads, and
          blocking them can prevent playback. Try another server or use your
          browser’s pop-up blocker.
        </p>
        <EpisodeXpClaim showId={showId} season={season} episode={episode} />
      </div>

      {!animeId && animeLookupError && (
        <p className="player-notice">{animeLookupError} Playing with a standard server instead.</p>
      )}
    </>
  );
}
