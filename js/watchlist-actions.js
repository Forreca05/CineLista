// ---------- Ações de watchlist / vistos (cartões) ----------
function isInWatchlist(id, type) {
  const data = getCurrentUserData();
  if (!data) return false;
  return data.watchlist.some((i) => i.id === id && i.type === type);
}

// Uma série só conta como "vista" quando todos os episódios conhecidos estão marcados.
// "watchedUpTo" guarda quantos episódios existiam no total quando foi marcada de uma vez
// (botão/ícone "visto", sem passar pelas checkboxes por episódio) — se entretanto saírem
// episódios novos (totalEpisodes sobe), deixa de bater certo e a série volta sozinha para
// "a ver", em vez de ficar "vista" para sempre por causa de uma flag fixa.
function isEntryFullyWatched(entry) {
  if (!entry) return false;
  if (entry.type !== "tv" || !entry.totalEpisodes) return true;
  if (entry.watchedUpTo && entry.watchedUpTo >= entry.totalEpisodes) return true;
  if (entry.episodes) return entry.episodes.length >= entry.totalEpisodes;
  return true;
}

function isWatched(id, type) {
  const data = getCurrentUserData();
  if (!data) return false;
  return isEntryFullyWatched(data.watched.find((i) => i.id === id && i.type === type));
}

function toggleWatchlist(item) {
  if (!isLoggedIn()) return openAuthModal("login");
  updateUserData((user) => {
    const idx = user.watchlist.findIndex((i) => i.id === item.id && i.type === item.type);
    if (idx >= 0) user.watchlist.splice(idx, 1);
    else user.watchlist.push({ ...item, addedAt: Date.now() });
  });
}

// Marca todos os episódios de todas as temporadas como vistos numa entrada. Quando temos a
// lista de temporadas (ficha do filme/série, com episode_count por temporada), preenche mesmo
// entry.episodes — para os checkboxes por episódio aparecerem todos marcados ao reabrir. Sem
// essa lista (ex.: botão rápido no cartão, fora da ficha), cai para o antigo "watchedUpTo".
function markAllEpisodesWatched(entry, seasons) {
  delete entry.watchedUpTo;
  if (seasons && seasons.length) {
    entry.episodes = [];
    seasons.forEach((s) => {
      for (let ep = 1; ep <= s.episode_count; ep++) entry.episodes.push(episodeKey(s.season_number, ep));
    });
  } else {
    entry.watchedUpTo = entry.totalEpisodes || null;
  }
}

function toggleWatched(item, rating, seasons) {
  if (!isLoggedIn()) return openAuthModal("login");
  updateUserData((user) => {
    const idx = user.watched.findIndex((i) => i.id === item.id && i.type === item.type);

    if (rating === undefined) {
      // Toggle binário (ícone/botão "visto"): completa se estiver incompleto, remove se já estiver completo.
      if (idx >= 0 && isEntryFullyWatched(user.watched[idx])) {
        user.watched.splice(idx, 1);
      } else if (idx >= 0) {
        if (item.total_episodes) user.watched[idx].totalEpisodes = item.total_episodes;
        if (item.episode_runtime) user.watched[idx].episodeRuntime = item.episode_runtime;
        if (item.type === "tv") markAllEpisodesWatched(user.watched[idx], seasons);
      } else {
        const entry = { ...item, rating: 0, note: "", watchedAt: Date.now() };
        if (item.type === "tv") {
          entry.episodes = [];
          entry.totalEpisodes = item.total_episodes || null;
          entry.episodeRuntime = item.episode_runtime || null;
          markAllEpisodesWatched(entry, seasons);
        }
        user.watched.push(entry);
        const wIdx = user.watchlist.findIndex((i) => i.id === item.id && i.type === item.type);
        if (wIdx >= 0) user.watchlist.splice(wIdx, 1);
      }
    } else if (idx >= 0) {
      user.watched[idx].rating = rating;
    } else {
      const entry = { ...item, rating, note: "", watchedAt: Date.now() };
      if (item.type === "tv") {
        entry.episodes = [];
        entry.totalEpisodes = item.total_episodes || null;
        entry.episodeRuntime = item.episode_runtime || null;
      }
      user.watched.push(entry);
      const wIdx = user.watchlist.findIndex((i) => i.id === item.id && i.type === item.type);
      if (wIdx >= 0) user.watchlist.splice(wIdx, 1);
    }
  });
}

function setWatchedNote(id, type, note) {
  updateUserData((user) => {
    const entry = user.watched.find((i) => i.id === id && i.type === type);
    if (entry) entry.note = note;
  });
}

