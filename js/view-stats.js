// ---------- Vista: Estatísticas ----------
const BADGES = [
  { icon: "🎬", name: "Primeira Vista", desc: "Marca 1 filme/série como visto", check: (d) => d.watched.length >= 1 },
  { icon: "🍿", name: "Maratonista", desc: "10 vistos", check: (d) => d.watched.length >= 10 },
  { icon: "🎞️", name: "Cinéfilo", desc: "50 vistos", check: (d) => d.watched.length >= 50 },
  { icon: "🏆", name: "Lenda do Cinema", desc: "100 vistos", check: (d) => d.watched.length >= 100 },
  { icon: "✍️", name: "Crítico", desc: "10 avaliações dadas", check: (d) => d.watched.filter((i) => i.rating > 0).length >= 10 },
  { icon: "📝", name: "Escritor", desc: "5 notas pessoais escritas", check: (d) => d.watched.filter((i) => i.note).length >= 5 },
  { icon: "🎭", name: "Explorador de Géneros", desc: "Filmes/séries de 5+ géneros diferentes", check: (d) => new Set(d.watched.flatMap((i) => i.genre_ids || [])).size >= 5 },
  { icon: "💬", name: "Menace", desc: "Guarda a tua primeira memória", check: (d) => d.memories.length >= 1 },
  { icon: "🗝️", name: "Não me esqueço", desc: "20 memórias guardadas", check: (d) => d.memories.length >= 20 },
  { icon: "🥇", name: "Decidido", desc: "Completa um top 10", check: (d) => d.tops.some((t) => t.items.length >= 10) },
  { icon: "📚", name: "Colecionador", desc: "20 títulos na watchlist", check: (d) => d.watchlist.length >= 20 },
];

function renderBadges(data) {
  const container = document.getElementById("badges-grid");
  container.innerHTML = BADGES.map((badge) => {
    const unlocked = badge.check(data);
    return `
      <div class="badge-card ${unlocked ? "unlocked" : ""}">
        <span class="badge-icon">${badge.icon}</span>
        <span class="badge-name">${badge.name}</span>
        <span class="badge-desc">${badge.desc}</span>
      </div>
    `;
  }).join("");
}

function renderBarChart(containerId, entries, emptyMessage) {
  const container = document.getElementById(containerId);
  const withCounts = entries.filter(([, count]) => count > 0);
  container.innerHTML = "";
  if (!withCounts.length) {
    container.innerHTML = `<div class="empty-state">${emptyMessage}</div>`;
    return;
  }
  const max = Math.max(...withCounts.map(([, count]) => count));
  withCounts.forEach(([label, count]) => {
    const row = document.createElement("div");
    row.className = "genre-row";
    row.innerHTML = `
      <span class="genre-name">${label}</span>
      <div class="genre-bar-track"><div class="genre-bar-fill" style="width:${(count / max) * 100}%"></div></div>
      <span class="genre-count">${count}</span>
    `;
    container.appendChild(row);
  });
}

function renderStatsView() {
  if (!isLoggedIn()) {
    statsLoginRequired.classList.remove("hidden");
    statsContent.classList.add("hidden");
    return;
  }
  statsLoginRequired.classList.add("hidden");
  statsContent.classList.remove("hidden");

  const data = getCurrentUserData();
  const watched = data.watched;
  const fullyWatched = watched.filter(isEntryFullyWatched);
  const watching = watched.filter((i) => !isEntryFullyWatched(i));
  const watchlistCount = data.watchlist.length;

  renderBadges(data);

  document.getElementById("stat-watched").textContent = fullyWatched.length;
  document.getElementById("stat-watching").textContent = watching.length;
  document.getElementById("stat-towatch").textContent = watchlistCount;

  // Avaliações contam mesmo em séries ainda a meio — o utilizador já deu a opinião dele.
  const rated = watched.filter((i) => i.rating > 0);
  const avgRating = rated.length
    ? (rated.reduce((sum, i) => sum + i.rating, 0) / rated.length).toFixed(1)
    : "-";
  document.getElementById("stat-avg-rating").textContent = avgRating;

  // Géneros favoritos só a partir do que está mesmo completo, para bater certo com "Vistos".
  const genreCounts = {};
  fullyWatched.forEach((item) => {
    (item.genre_ids || []).forEach((gid) => {
      const name = state.genres[item.type]?.[gid];
      if (!name) return;
      genreCounts[name] = (genreCounts[name] || 0) + 1;
    });
  });

  const sortedGenres = Object.entries(genreCounts).sort((a, b) => b[1] - a[1]);

  document.getElementById("stat-favorite-genre").textContent = sortedGenres.length ? sortedGenres[0][0] : "-";

  // Tempo visto: filmes contam o runtime completo; séries contam pelos episódios realmente
  // marcados (ou pelo total, se foste tu que marcaste a série toda de uma vez) × duração média
  // por episódio — antes disto, séries nunca entravam nesta conta.
  const totalMinutes = watched.reduce((sum, i) => {
    if (i.type === "movie") return sum + (i.runtime_minutes || 0);
    const episodeCount = i.episodes && i.episodes.length ? i.episodes.length : i.watchedUpTo || 0;
    return sum + episodeCount * (i.episodeRuntime || 0);
  }, 0);
  document.getElementById("stat-watch-time").textContent = totalMinutes ? `${Math.round(totalMinutes / 60)}h` : "0h";

  renderBarChart(
    "type-chart",
    [
      ["Filmes", fullyWatched.filter((i) => i.type === "movie").length],
      ["Séries", fullyWatched.filter((i) => i.type === "tv").length],
    ],
    "Marca filmes/séries como vistos para veres a proporção."
  );

  renderBarChart(
    "rating-chart",
    [5, 4, 3, 2, 1].map((r) => [`${r} ★`, rated.filter((i) => i.rating === r).length]),
    "Marca avaliações para veres a distribuição."
  );

  const yearCounts = {};
  watched.forEach((i) => {
    const year = new Date(i.watchedAt).getFullYear();
    yearCounts[year] = (yearCounts[year] || 0) + 1;
  });
  renderBarChart(
    "year-chart",
    Object.entries(yearCounts).sort((a, b) => a[0] - b[0]),
    "Sem atividade registada ainda."
  );

  const genreChart = document.getElementById("genre-chart");
  genreChart.innerHTML = "";
  if (!sortedGenres.length) {
    genreChart.innerHTML = `<div class="empty-state">Marca filmes/séries como vistos para veres os teus géneros favoritos.</div>`;
  } else {
    const max = sortedGenres[0][1];
    sortedGenres.slice(0, 8).forEach(([name, count]) => {
      const row = document.createElement("div");
      row.className = "genre-row";
      row.innerHTML = `
        <span class="genre-name">${name}</span>
        <div class="genre-bar-track"><div class="genre-bar-fill" style="width:${(count / max) * 100}%"></div></div>
        <span class="genre-count">${count}</span>
      `;
      genreChart.appendChild(row);
    });
  }
}

