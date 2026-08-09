// ---------- Vista: Perfil ----------
// Página pessoal: cabeçalho com avatar/conquistas, recap do ano corrente, recomendações
// derivadas dos géneros mais bem avaliados e um "diário" cronológico do que foi visto.
function renderProfileView() {
  const loginRequired = document.getElementById("profile-login-required");
  const content = document.getElementById("profile-content");
  if (!isLoggedIn()) {
    loginRequired.classList.remove("hidden");
    content.classList.add("hidden");
    return;
  }
  loginRequired.classList.add("hidden");
  content.classList.remove("hidden");

  const username = getCurrentUsername();
  const data = getCurrentUserData();

  renderAvatarEl(document.getElementById("profile-header-avatar"), data.avatar, username);
  document.getElementById("profile-header-name").textContent = username;

  const memberSince = data.createdAt
    ? `Membro desde ${new Date(data.createdAt).toLocaleDateString("pt-PT", { month: "long", year: "numeric" })}`
    : "Membro CineLista";
  document.getElementById("profile-header-meta").textContent = memberSince;

  renderProfileBadgesChip(data);
  renderProfileRecap(data);
  renderProfileDiary(data);
  renderProfileRecommendations(data);
}

// Selo de conquistas no canto do avatar: em vez de espalhar os ícones pelo cabeçalho, fica um
// único indicador compacto (contagem) que abre um popover com a lista completa ao clicar —
// o cabeçalho não cresce (nem quebra em mobile) por muitas conquistas que desbloqueies.
function renderProfileBadgesChip(data) {
  const unlockedBadges = BADGES.filter((b) => b.check(data));
  const chip = document.getElementById("profile-badges-chip");
  const popover = document.getElementById("profile-badges-popover");

  chip.classList.toggle("has-unlocked", unlockedBadges.length > 0);
  document.getElementById("profile-badges-chip-count").textContent = unlockedBadges.length;
  chip.title = `${unlockedBadges.length}/${BADGES.length} conquistas desbloqueadas`;

  document.getElementById("profile-badges-popover-list").innerHTML = BADGES.map((b) => {
    const unlocked = b.check(data);
    return `
      <div class="profile-badges-popover-item ${unlocked ? "unlocked" : ""}">
        <span class="profile-badges-popover-icon">${b.icon}</span>
        <div>
          <div class="profile-badges-popover-name">${b.name}</div>
          <div class="profile-badges-popover-desc">${b.desc}</div>
        </div>
      </div>
    `;
  }).join("");

  chip.onclick = (e) => {
    e.stopPropagation();
    popover.classList.toggle("hidden");
  };
}

// Fecha o popover de conquistas ao clicar fora — um único listener para a vida da página,
// em vez de um por cada renderização do perfil (senão empilhavam-se a cada visita à vista).
document.addEventListener("click", (e) => {
  const popover = document.getElementById("profile-badges-popover");
  const chip = document.getElementById("profile-badges-chip");
  if (popover && !popover.classList.contains("hidden") && !popover.contains(e.target) && e.target !== chip) {
    popover.classList.add("hidden");
  }
});

function renderProfileRecap(data) {
  const year = new Date().getFullYear();
  document.getElementById("profile-recap-year").textContent = year;

  const watchedThisYear = data.watched.filter((i) => i.watchedAt && new Date(i.watchedAt).getFullYear() === year);

  const minutes = watchedThisYear.reduce((sum, i) => {
    if (i.type === "movie") return sum + (i.runtime_minutes || 0);
    const episodeCount = i.episodes && i.episodes.length ? i.episodes.length : i.watchedUpTo || 0;
    return sum + episodeCount * (i.episodeRuntime || 0);
  }, 0);

  const genreCounts = {};
  watchedThisYear.forEach((item) => {
    (item.genre_ids || []).forEach((gid) => {
      const name = state.genres[item.type]?.[gid];
      if (!name) return;
      genreCounts[name] = (genreCounts[name] || 0) + 1;
    });
  });
  const topGenre = Object.entries(genreCounts).sort((a, b) => b[1] - a[1])[0];
  const topRated = [...watchedThisYear].filter((i) => i.rating > 0).sort((a, b) => b.rating - a.rating)[0];

  document.getElementById("profile-recap-cards").innerHTML = `
    <div class="stat-card">
      <span class="stat-card-icon">🎬</span>
      <span class="stat-number">${watchedThisYear.length}</span>
      <span class="stat-label">Vistos em ${year}</span>
    </div>
    <div class="stat-card">
      <span class="stat-card-icon">⏱️</span>
      <span class="stat-number">${minutes ? Math.round(minutes / 60) + "h" : "0h"}</span>
      <span class="stat-label">Tempo visto</span>
    </div>
    <div class="stat-card">
      <span class="stat-card-icon">🎭</span>
      <span class="stat-number">${topGenre ? topGenre[0] : "-"}</span>
      <span class="stat-label">Género do ano</span>
    </div>
    <div class="stat-card">
      <span class="stat-card-icon">⭐</span>
      <span class="stat-number">${topRated ? "★".repeat(topRated.rating) : "-"}</span>
      <span class="stat-label">${topRated ? topRated.title : "Melhor avaliação"}</span>
    </div>
  `;
}

function renderProfileDiary(data) {
  const container = document.getElementById("profile-diary");
  const entries = [...data.watched]
    .filter((i) => i.watchedAt || i.lastActivityAt)
    .sort((a, b) => (b.lastActivityAt || b.watchedAt || 0) - (a.lastActivityAt || a.watchedAt || 0));

  container.classList.toggle("has-entries", entries.length > 0);
  if (!entries.length) {
    container.innerHTML = `<div class="empty-state">Ainda não marcaste nada como visto — o teu diário aparece aqui.</div>`;
    return;
  }

  const todayKey = new Date().toISOString().slice(0, 10);
  let currentMonthKey = null;
  let html = "";
  entries.forEach((item) => {
    const date = new Date(item.lastActivityAt || item.watchedAt);
    const monthKey = `${date.getFullYear()}-${date.getMonth()}`;
    if (monthKey !== currentMonthKey) {
      currentMonthKey = monthKey;
      html += `<h4 class="diary-month-label">${date.toLocaleDateString("pt-PT", { month: "long", year: "numeric" })}</h4>`;
    }
    const ratingHtml = item.rating
      ? `<span class="diary-entry-rating">${"★".repeat(item.rating)}${"☆".repeat(5 - item.rating)}</span>`
      : "";
    const progressHtml =
      item.type === "tv" && !isEntryFullyWatched(item)
        ? `<span class="diary-entry-progress">${item.episodes?.length || 0}/${item.totalEpisodes || "?"} ep.</span>`
        : "";
    const noteHtml = item.note ? `<div class="diary-entry-note">"${item.note}"</div>` : "";
    const relative = calendarRelativeLabel(todayKey, date.toISOString().slice(0, 10));
    html += `
      <div class="diary-entry" data-id="${item.id}" data-type="${item.type}">
        <span class="diary-entry-dot"></span>
        <img class="diary-entry-poster" src="${posterUrl(item.poster_path)}" alt="${item.title}" loading="lazy">
        <div class="diary-entry-body">
          <div class="diary-entry-title">${item.title}</div>
          <div class="diary-entry-meta">
            <span>${date.toLocaleDateString("pt-PT", { day: "2-digit", month: "short" })} · ${relative}</span>
            ${ratingHtml}
            ${progressHtml}
          </div>
          ${noteHtml}
        </div>
      </div>
    `;
  });
  container.innerHTML = html;
  container.querySelectorAll(".diary-entry").forEach((el) => {
    el.addEventListener("click", () => openModal(Number(el.dataset.id), el.dataset.type));
  });
}

// Recomendações "porque gostaste de X": olha para o género mais comum entre os títulos com
// avaliação alta (4-5 estrelas) e sugere popular/bem-avaliado desse género, excluindo o que já
// está na watchlist ou já foi visto.
async function renderProfileRecommendations(data) {
  const section = document.getElementById("profile-recs-section");
  const row = document.getElementById("profile-recs-row");

  const highlyRated = data.watched.filter((i) => i.rating >= 4);
  const genreCounts = {};
  highlyRated.forEach((item) => {
    (item.genre_ids || []).forEach((gid) => {
      const key = `${item.type}:${gid}`;
      genreCounts[key] = (genreCounts[key] || 0) + 1;
    });
  });
  const sorted = Object.entries(genreCounts).sort((a, b) => b[1] - a[1]);
  if (!sorted.length) {
    section.classList.add("hidden");
    return;
  }
  const [genreType, genreId] = sorted[0][0].split(":");
  const genreName = state.genres[genreType]?.[genreId] || "";
  document.getElementById("profile-recs-genre").textContent = genreName;

  const excludeIds = new Set([...data.watched, ...data.watchlist].map((i) => `${i.type}:${i.id}`));

  try {
    const result = await tmdbFetch(`/discover/${genreType}`, {
      with_genres: genreId,
      sort_by: "vote_average.desc",
      "vote_count.gte": 300,
    });
    const recs = (result.results || []).filter((r) => !excludeIds.has(`${genreType}:${r.id}`)).slice(0, 10);
    if (!recs.length) {
      section.classList.add("hidden");
      return;
    }
    section.classList.remove("hidden");
    renderGrid(row, recs, genreType);
  } catch (err) {
    section.classList.add("hidden");
    console.error(err);
  }
}

