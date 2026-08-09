// ---------- Tracking de episódios/temporadas (séries) ----------
function episodeKey(season, episode) {
  return `S${season}E${episode}`;
}

function getWatchedEpisodes(id, type) {
  if (!isLoggedIn()) return [];
  const entry = getCurrentUserData().watched.find((i) => i.id === id && i.type === type);
  return entry?.episodes || [];
}

function isEpisodeWatched(id, type, season, episode) {
  return getWatchedEpisodes(id, type).includes(episodeKey(season, episode));
}

function getEpisodeRating(id, type, season, episode) {
  if (!isLoggedIn()) return 0;
  const entry = getCurrentUserData().watched.find((i) => i.id === id && i.type === type);
  return entry?.episodeRatings?.[episodeKey(season, episode)] || 0;
}

// Avaliar um episódio implica tê-lo visto — se ainda não estava marcado, marca-o também,
// tal como avaliar a série inteira (estrelas no topo do modal) a dá como totalmente vista.
function setEpisodeRating(item, season, episode, rating) {
  if (!isLoggedIn()) return openAuthModal("login");
  const key = episodeKey(season, episode);
  updateUserData((user) => {
    const entry = ensureWatchedEntry(user, item);
    delete entry.watchedUpTo;
    entry.lastActivityAt = Date.now();
    if (!entry.episodeRatings) entry.episodeRatings = {};
    entry.episodeRatings[key] = rating;
    if (!entry.episodes.includes(key)) entry.episodes.push(key);
  });
}

function ensureWatchedEntry(user, item) {
  let entry = user.watched.find((i) => i.id === item.id && i.type === item.type);
  if (!entry) {
    entry = { ...item, rating: 0, note: "", episodes: [], watchedAt: Date.now() };
    user.watched.push(entry);
    const wIdx = user.watchlist.findIndex((i) => i.id === item.id && i.type === item.type);
    if (wIdx >= 0) user.watchlist.splice(wIdx, 1);
  }
  if (!entry.episodes) entry.episodes = [];
  if (item.total_episodes) entry.totalEpisodes = item.total_episodes;
  if (item.episode_runtime) entry.episodeRuntime = item.episode_runtime;
  return entry;
}

// Uma série só deve aparecer em "A ver" depois de pelo menos 1 episódio marcado como visto —
// se a entrada acabar sem episódios (ex.: marcou e desmarcou logo a seguir), não faz sentido
// mantê-la em "watched" só por ter sido tocada.
function dropWatchedEntryIfEmpty(user, item) {
  if (item.type !== "tv") return;
  const idx = user.watched.findIndex((i) => i.id === item.id && i.type === item.type);
  if (idx >= 0 && user.watched[idx].episodes?.length === 0) user.watched.splice(idx, 1);
}

function toggleEpisodeWatched(item, season, episode) {
  if (!isLoggedIn()) return openAuthModal("login");
  const key = episodeKey(season, episode);
  updateUserData((user) => {
    const entry = ensureWatchedEntry(user, item);
    delete entry.watchedUpTo; // volta a derivar o estado "visto" da lista real de episódios
    entry.lastActivityAt = Date.now(); // usado para ordenar a fila "Continuar a ver"
    const idx = entry.episodes.indexOf(key);
    if (idx >= 0) entry.episodes.splice(idx, 1);
    else entry.episodes.push(key);
    dropWatchedEntryIfEmpty(user, item);
  });
}

function setSeasonWatched(item, season, episodeNumbers, watched) {
  if (!isLoggedIn()) return openAuthModal("login");
  updateUserData((user) => {
    const entry = ensureWatchedEntry(user, item);
    delete entry.watchedUpTo;
    entry.lastActivityAt = Date.now();
    episodeNumbers.forEach((ep) => {
      const key = episodeKey(season, ep);
      const idx = entry.episodes.indexOf(key);
      if (watched && idx === -1) entry.episodes.push(key);
      else if (!watched && idx >= 0) entry.episodes.splice(idx, 1);
    });
    dropWatchedEntryIfEmpty(user, item);
  });
}

function itemFromApiResult(result, type) {
  return {
    id: result.id,
    type,
    title: result.title || result.name,
    poster_path: result.poster_path,
    release_date: result.release_date || result.first_air_date || "",
    vote_average: result.vote_average,
    genre_ids: result.genre_ids || [],
    original_language: result.original_language || "",
  };
}

const ANIMATION_GENRE_ID = 16;

function isAnime(item) {
  return (item.genre_ids || []).includes(ANIMATION_GENRE_ID) && item.original_language === "ja";
}

function itemCategory(item) {
  if (isAnime(item)) return "anime";
  return item.type === "movie" ? "movie" : "tv";
}

