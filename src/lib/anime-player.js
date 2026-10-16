export function getAnimeServers({ anilistId, malId, episode, audio }) {
  const id = encodeURIComponent(anilistId);
  const ep = encodeURIComponent(episode);
  const lang = encodeURIComponent(audio);
  const servers = [
    {
      name: "VidNest",
      url: `https://vidnest.fun/anime/${id}/${ep}/${lang}`,
    },
    {
      name: "VidNest AnimePahe",
      url: `https://vidnest.fun/animepahe/${id}/${ep}/${lang}`,
    },
    {
      name: "Videasy",
      url: `https://player.videasy.net/anime/${id}/${ep}${
        audio === "dub" ? "?dub=true" : ""
      }`,
    },
    {
      name: "MegaPlay AniList",
      url: `https://megaplay.buzz/stream/ani/${id}/${ep}/${lang}`,
    },
  ];

  if (malId) {
    const mal = encodeURIComponent(malId);
    servers.push(
      {
        name: "VidLink",
        url: `https://vidlink.pro/anime/${mal}/${ep}/${lang}?fallback=true`,
      },
      {
        name: "MegaPlay MAL",
        url: `https://megaplay.buzz/stream/mal/${mal}/${ep}/${lang}`,
      }
    );
  }

  return servers;
}

export function getTmdbFallbackServers({ id, type, season, episode }) {
  const mediaId = encodeURIComponent(id);

  if (type === "movie") {
    return [
      {
        name: "Server 1",
        url: `https://vidfast.vc/movie/${mediaId}?autoPlay=true`,
      },
      {
        name: "Server 2",
        url: `https://cinesrc.st/embed/movie/${mediaId}?autoplay=true`,
      },
      {
        name: "Server 3",
        url: `https://vidcore.io/movie/${mediaId}?autoPlay=true&theme=040404`,
      },
    ];
  }

  const currentSeason = encodeURIComponent(season);
  const currentEpisode = encodeURIComponent(episode);
  return [
    {
      name: "Server 1",
      url: `https://vidfast.vc/tv/${mediaId}/${currentSeason}/${currentEpisode}?autoPlay=true`,
    },
    {
      name: "Server 2",
      url: `https://cinesrc.st/embed/tv/${mediaId}?s=${currentSeason}&e=${currentEpisode}&autoplay=true`,
    },
    {
      name: "Server 3",
      url: `https://vidcore.io/tv/${mediaId}/${currentSeason}/${currentEpisode}?autoPlay=true&theme=040404&nextButton=true&autoNext=true`,
    },
    {
      name: "Server 4",
      url: `https://vidsrc.me/embed/tv?tmdb=${mediaId}&season=${currentSeason}&episode=${currentEpisode}&autoplay=true`,
    },
    {
      name: "Server 5",
      url: `https://vidsrc2.ru/embed/tv/${mediaId}/${currentSeason}/${currentEpisode}?autoplay=true`,
    },
    {
      name: "Server 6",
      url: `https://vsembed.ru/embed/tv/${mediaId}/${currentSeason}/${currentEpisode}?autoplay=true`,
    },
    {
      name: "Server 7",
      url: `https://vidlink.pro/tv/${mediaId}/${currentSeason}/${currentEpisode}?autoplay=true`,
    },
  ];
}
