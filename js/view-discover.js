// ---------- Vista: Descobrir ----------
// Parâmetros que restringem o /discover a animação japonesa, usados pela aba "Animes".
const ANIME_PARAMS = { with_genres: "16", with_original_language: "ja", include_adult: false };
function isAnimeResult(r) {
  return r.original_language === "ja" && (r.genre_ids || []).includes(16);
}

function skeletonCards(n) {
  return Array.from({ length: n })
    .map(() => `<div class="skeleton-card"><div class="skeleton-poster"></div></div>`)
    .join("");
}

// "anime" não é um tipo de media da TMDb — mapeia sempre para /tv (onde vive a maioria dos animes);
// os filmes de animação japonesa entram à parte pela fila "Filmes de animação japonesa".
function apiType() {
  return state.type === "anime" ? "tv" : state.type;
}

function populateGenreFilter() {
  const genres = state.genres[apiType()] || {};
  const current = genreFilterSelect.value;
  genreFilterSelect.innerHTML = `<option value="">Todos os géneros</option>`;
  Object.entries(genres)
    .sort((a, b) => a[1].localeCompare(b[1]))
    .forEach(([id, name]) => {
      genreFilterSelect.innerHTML += `<option value="${id}">${name}</option>`;
    });
  genreFilterSelect.value = current && genres[current] ? current : "";
}

function isFiltering() {
  return !!state.query || !!state.genreFilter || !!state.providerFilter || state.sortFilter !== "popularity.desc";
}

// ---------- Filtro por plataforma de streaming (Portugal) ----------
// Cacheia por tipo de media (movie/tv) — "anime" mapeia para /tv, tal como no resto do código.
async function populateProviderFilter() {
  const type = apiType();
  if (!state.providers) state.providers = {};
  if (!state.providers[type]) {
    if (!hasValidApiKey()) return;
    try {
      const data = await tmdbFetch(`/watch/providers/${type}`, { watch_region: "PT" });
      state.providers[type] = (data.results || [])
        .filter((p) => p.display_priorities?.PT !== undefined || p.display_priority !== undefined)
        .sort((a, b) => (a.display_priorities?.PT ?? a.display_priority ?? 99) - (b.display_priorities?.PT ?? b.display_priority ?? 99))
        .slice(0, 20);
    } catch (err) {
      state.providers[type] = [];
      console.error(err);
    }
  }
  const current = providerFilterSelect.value;
  providerFilterSelect.innerHTML = `<option value="">Todas as plataformas</option>`;
  state.providers[type].forEach((p) => {
    providerFilterSelect.innerHTML += `<option value="${p.provider_id}">${p.provider_name}</option>`;
  });
  providerFilterSelect.value = state.providers[type].some((p) => String(p.provider_id) === current) ? current : "";
}

// ---------- Fila "Continuar a ver" (séries a meio na watchlist) ----------
function renderContinueWatching() {
  const section = document.getElementById("continue-watching-section");
  const row = document.getElementById("continue-watching-row");
  if (!isLoggedIn() || isFiltering()) {
    section.classList.add("hidden");
    return;
  }
  const data = getCurrentUserData();
  const watching = data.watched
    .filter((i) => i.type === "tv" && !isEntryFullyWatched(i) && (i.episodes || []).length > 0)
    .sort((a, b) => (b.lastActivityAt || b.watchedAt || 0) - (a.lastActivityAt || a.watchedAt || 0));

  if (!watching.length) {
    section.classList.add("hidden");
    return;
  }
  section.classList.remove("hidden");
  row.innerHTML = "";
  watching.forEach((item) => {
    const pct = item.totalEpisodes ? Math.round((item.episodes.length / item.totalEpisodes) * 100) : 0;

    const card = document.createElement("div");
    card.className = "continue-card";
    card.innerHTML = `
      <div class="continue-thumb">
        <img src="${posterUrl(item.poster_path)}" alt="" loading="lazy">
        <button class="icon-btn watched-btn" title="Marcar como visto" aria-label="Marcar como visto">${icon("eye")}</button>
      </div>
      <div class="continue-body">
        <div class="continue-title">${escapeHtml(item.title)}</div>
        <div class="continue-meta">${item.episodes.length}/${item.totalEpisodes} episódios</div>
        <div class="continue-bar"><div class="continue-bar-fill" style="width:${pct}%"></div></div>
      </div>
    `;
    card.addEventListener("click", () => openModal(item.id, item.type));
    card.querySelector(".watched-btn").addEventListener("click", (e) => {
      e.stopPropagation();
      toggleWatched(item);
      renderContinueWatching();
    });
    row.appendChild(card);
  });
}

// O hero deixou de mostrar sempre o mesmo destaque parado: agora roda entre os primeiros
// resultados com backdrop do endpoint, como um pequeno carrossel — troca sozinho de tempos a
// tempos, para/retoma ao passar o rato, e também dá para navegar manualmente pelos pontinhos.
const HERO_ROTATE_MS = 7000;
const HERO_SLIDE_COUNT = 5;
let heroSlides = [];
let heroSlideIndex = 0;
let heroRotationTimer = null;

async function renderHero(endpoint, params = {}) {
  clearInterval(heroRotationTimer);
  try {
    const type = apiType();
    const data = await tmdbFetch(endpoint, params);
    const items = (data.results || []).filter((r) => r.backdrop_path).slice(0, HERO_SLIDE_COUNT);
    if (!items.length) {
      heroSlides = [];
      hero.classList.add("hidden");
      return;
    }
    heroSlides = items.map((raw) => ({ raw, item: itemFromApiResult(raw, type) }));
    renderHeroDots();
    document.getElementById("hero-prev-btn").classList.toggle("hidden", heroSlides.length < 2);
    document.getElementById("hero-next-btn").classList.toggle("hidden", heroSlides.length < 2);
    showHeroSlide(0, { instant: true });
    hero.classList.remove("hidden");
    startHeroRotation();
  } catch (err) {
    hero.classList.add("hidden");
    console.error(err);
  }
}

function renderHeroDots() {
  const dots = document.getElementById("hero-dots");
  if (heroSlides.length < 2) {
    dots.innerHTML = "";
    return;
  }
  dots.innerHTML = heroSlides
    .map((_, i) => `<button class="hero-dot" type="button" aria-label="Destaque ${i + 1}"></button>`)
    .join("");
  dots.querySelectorAll(".hero-dot").forEach((dot, i) => {
    dot.addEventListener("click", () => {
      showHeroSlide(i);
      startHeroRotation(); // escolher um manualmente reinicia a contagem para o próximo
    });
  });
}

function startHeroRotation() {
  clearInterval(heroRotationTimer);
  if (heroSlides.length < 2) return;
  heroRotationTimer = setInterval(() => {
    showHeroSlide((heroSlideIndex + 1) % heroSlides.length);
  }, HERO_ROTATE_MS);
}

function showHeroSlide(index, { instant = false } = {}) {
  heroSlideIndex = index;
  const { raw, item: heroItem } = heroSlides[index];
  const type = apiType();

  const applySlide = () => {
    hero.dataset.id = heroItem.id;
    heroBackdrop.src = `${TMDB_BACKDROP_URL}${raw.backdrop_path}`;
    heroTitle.textContent = heroItem.title;
    heroOverview.textContent = raw.overview || "";
    heroWatchlistBtn.textContent = isInWatchlist(heroItem.id, type) ? "Na lista" : "Quero ver";
    heroDetailsBtn.onclick = () => openModal(heroItem.id, type);
    heroWatchlistBtn.onclick = () => {
      toggleWatchlist(heroItem);
      heroWatchlistBtn.textContent = isInWatchlist(heroItem.id, type) ? "Na lista" : "Quero ver";
    };
    document.querySelectorAll("#hero-dots .hero-dot").forEach((d, i) => d.classList.toggle("active", i === index));
  };

  if (instant) {
    applySlide();
    return;
  }
  hero.classList.add("is-transitioning");
  setTimeout(() => {
    applySlide();
    hero.classList.remove("is-transitioning");
  }, 350);
}

hero.addEventListener("mouseenter", () => clearInterval(heroRotationTimer));
hero.addEventListener("mouseleave", startHeroRotation);

document.getElementById("hero-prev-btn").addEventListener("click", (e) => {
  e.stopPropagation();
  showHeroSlide((heroSlideIndex - 1 + heroSlides.length) % heroSlides.length);
  startHeroRotation(); // navegar manualmente reinicia a contagem para o próximo, tal como os dots
});

document.getElementById("hero-next-btn").addEventListener("click", (e) => {
  e.stopPropagation();
  showHeroSlide((heroSlideIndex + 1) % heroSlides.length);
  startHeroRotation();
});

async function renderRow(title, endpoint, params = {}, overrideType) {
  const section = document.createElement("div");
  section.className = "row-section";
  section.innerHTML = `<h3 class="row-title">${title}</h3><div class="row-scroll">${skeletonCards(6)}</div>`;
  rowsContainer.appendChild(section);

  try {
    const data = await tmdbFetch(endpoint, params);
    const scroll = section.querySelector(".row-scroll");
    renderGrid(scroll, (data.results || []).slice(0, 12), overrideType || apiType());
  } catch (err) {
    section.remove();
    console.error(err);
  }
}

async function loadRows() {
  rowsContainer.innerHTML = "";
  const rows =
    state.type === "movie"
      ? [
          renderHero("/trending/movie/day"),
          renderRow("Nos cinemas em Portugal", "/movie/now_playing", { region: "PT" }),
          renderRow("Filmes populares", "/movie/popular"),
          renderRow("Mais bem avaliados", "/movie/top_rated"),
          renderRow("Em tendência esta semana", "/trending/movie/week"),
          renderRow("Em breve nos cinemas", "/movie/upcoming", { region: "PT" }),
          renderRow("Cinema português", "/discover/movie", { with_origin_country: "PT", sort_by: "popularity.desc" }),
          renderRow("Terror a sério", "/discover/movie", { with_genres: "27", sort_by: "vote_average.desc", "vote_count.gte": 300 }),
        ]
      : state.type === "tv"
      ? [
          renderHero("/trending/tv/day"),
          renderRow("No ar agora", "/tv/on_the_air"),
          renderRow("A estrear hoje", "/tv/airing_today"),
          renderRow("Séries populares", "/tv/popular"),
          renderRow("Séries mais bem avaliadas", "/tv/top_rated"),
          renderRow("Em tendência esta semana", "/trending/tv/week"),
        ]
      : [
          renderHero("/discover/tv", { ...ANIME_PARAMS, sort_by: "popularity.desc", "vote_count.gte": 50 }),
          renderRow("Séries populares", "/discover/tv", { ...ANIME_PARAMS, sort_by: "popularity.desc", "vote_count.gte": 50 }),
          renderRow("Melhor avaliadas", "/discover/tv", { ...ANIME_PARAMS, sort_by: "vote_average.desc", "vote_count.gte": 200 }),
          renderRow("Estreias recentes", "/discover/tv", {
            ...ANIME_PARAMS,
            sort_by: "first_air_date.desc",
            "first_air_date.lte": new Date().toISOString().slice(0, 10),
            "vote_count.gte": 20,
          }),
          renderRow(
            "Filmes de animação japonesa",
            "/discover/movie",
            { ...ANIME_PARAMS, sort_by: "popularity.desc", "vote_count.gte": 50 },
            "movie"
          ),
        ];
  await Promise.all(rows);
}

async function loadGrid(append = false) {
  loading.classList.remove("hidden");
  if (!append) {
    grid.innerHTML = skeletonCards(10);
    state.page = 1;
  }

  const type = apiType();
  try {
    let data;
    if (state.query) {
      sectionTitle.textContent = `Resultados para "${state.query}"`;
      data = await tmdbFetch(`/search/${type}`, { query: state.query, page: state.page });
      if (state.type === "anime") data = { ...data, results: (data.results || []).filter(isAnimeResult) };
    } else {
      sectionTitle.textContent = state.type === "movie" ? "Filmes" : state.type === "tv" ? "Séries" : "Animes";
      const params = { page: state.page, sort_by: state.sortFilter };
      if (state.type === "anime") {
        Object.assign(params, ANIME_PARAMS);
        if (state.genreFilter) params.with_genres = `16,${state.genreFilter}`;
      } else if (state.genreFilter) {
        params.with_genres = state.genreFilter;
      }
      if (state.providerFilter) {
        params.with_watch_providers = state.providerFilter;
        params.watch_region = "PT";
      }
      data = await tmdbFetch(`/discover/${type}`, params);
    }
    state.totalPages = data.total_pages || 1;

    if (append) {
      const items = (data.results || []).map((r) => itemFromApiResult(r, type));
      const frag = document.createElement("div");
      renderGrid(frag, items, type);
      grid.append(...frag.children);
    } else {
      renderGrid(grid, data.results || [], type);
    }

    loadMoreBtn.classList.toggle("hidden", state.page >= state.totalPages);
  } catch (err) {
    if (!append) grid.innerHTML = `<div class="empty-state">Não foi possível carregar os títulos. Recarrega a página para tentar outra vez.</div>`;
    console.error(err);
  } finally {
    loading.classList.add("hidden");
  }
}

async function loadDiscover() {
  if (!hasValidApiKey()) {
    apiKeyWarning.classList.remove("hidden");
    hero.classList.add("hidden");
    rowsContainer.innerHTML = "";
    grid.innerHTML = "";
    return;
  }
  apiKeyWarning.classList.add("hidden");
  populateGenreFilter();
  populateProviderFilter();
  renderContinueWatching();
  renderRecentlyViewed();
  renderMemoryRecall();

  const filtering = isFiltering();
  hero.classList.toggle("hidden", filtering);
  rowsContainer.classList.toggle("hidden", filtering);
  sectionTitle.classList.toggle("hidden", !filtering);
  grid.classList.toggle("hidden", !filtering);
  loadMoreBtn.classList.add("hidden");

  if (filtering) {
    await loadGrid(false);
  } else {
    hero.classList.remove("hidden");
    await loadRows();
  }
}

typeTabs.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    typeTabs.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    state.type = btn.dataset.type;
    state.query = "";
    state.genreFilter = "";
    state.providerFilter = "";
    state.sortFilter = "popularity.desc";
    genreFilterSelect.value = "";
    providerFilterSelect.value = "";
    sortFilterSelect.value = "popularity.desc";
    searchInput.value = "";
    loadDiscover();
  });
});

let searchDebounce;
let suggestDebounce;

searchInput.addEventListener("input", () => {
  clearTimeout(searchDebounce);
  searchDebounce = setTimeout(() => {
    // Noutras vistas só se mostram sugestões; sair da página a meio de escrever seria brusco.
    if (state.view !== "discover") return;
    state.query = searchInput.value.trim();
    loadDiscover();
  }, 400);

  clearTimeout(suggestDebounce);
  const q = searchInput.value.trim();
  if (!q || !hasValidApiKey()) {
    searchSuggestions.classList.add("hidden");
    return;
  }
  suggestDebounce = setTimeout(() => loadSuggestions(q), 250);
});

// Pesquisa filmes e séries de uma vez (as sugestões e as memórias não obrigam a escolher o tipo).
async function searchTitles(query) {
  const data = await tmdbFetch("/search/multi", { query, page: 1 });
  return (data.results || [])
    .filter((r) => r.media_type === "movie" || r.media_type === "tv")
    .map((r) => ({ ...itemFromApiResult(r, r.media_type), backdrop_path: r.backdrop_path }));
}

async function loadSuggestions(query) {
  try {
    const results = (await searchTitles(query)).slice(0, 6);
    if (searchInput.value.trim() !== query) return; // já se escreveu outra coisa entretanto
    searchSuggestions.classList.toggle("hidden", !results.length);
    searchSuggestions.innerHTML = results
      .map(
        (r) => `
          <button class="suggestion-item" type="button">
            <img src="${posterUrl(r.poster_path)}" alt="">
            <span>
              <span class="suggestion-title">${escapeHtml(r.title)}</span>
              <span class="suggestion-year">${r.type === "tv" ? "Série" : "Filme"}${r.release_date ? `, ${escapeHtml(r.release_date.slice(0, 4))}` : ""}</span>
            </span>
          </button>
        `
      )
      .join("");
    searchSuggestions.querySelectorAll(".suggestion-item").forEach((el, i) => {
      el.addEventListener("click", () => {
        searchSuggestions.classList.add("hidden");
        openModal(results[i].id, results[i].type);
      });
    });
  } catch (err) {
    console.error(err);
  }
}

document.addEventListener("click", (e) => {
  if (!e.target.closest(".search-wrap")) searchSuggestions.classList.add("hidden");
});

searchForm.addEventListener("submit", (e) => {
  e.preventDefault();
  clearTimeout(searchDebounce);
  searchSuggestions.classList.add("hidden");
  state.query = searchInput.value.trim();
  if (state.view === "discover") loadDiscover();
  else showView("discover");
});

randomPickBtn.addEventListener("click", async () => {
  if (!hasValidApiKey()) return;
  randomPickBtn.disabled = true;
  randomPickBtn.textContent = "A escolher...";
  try {
    const type = apiType();
    const page = Math.floor(Math.random() * 10) + 1;
    const params = { page };
    if (state.type === "anime") {
      Object.assign(params, ANIME_PARAMS);
      if (state.genreFilter) params.with_genres = `16,${state.genreFilter}`;
    } else if (state.genreFilter) {
      params.with_genres = state.genreFilter;
    }
    const data = await tmdbFetch(`/discover/${type}`, params);
    const results = data.results || [];
    if (results.length) {
      const pick = results[Math.floor(Math.random() * results.length)];
      openModal(pick.id, type);
    }
  } catch (err) {
    console.error(err);
  } finally {
    randomPickBtn.disabled = false;
    randomPickBtn.textContent = "Escolhe por mim";
  }
});

genreFilterSelect.addEventListener("change", () => {
  state.genreFilter = genreFilterSelect.value;
  loadDiscover();
});

providerFilterSelect.addEventListener("change", () => {
  state.providerFilter = providerFilterSelect.value;
  loadDiscover();
});

sortFilterSelect.addEventListener("change", () => {
  state.sortFilter = sortFilterSelect.value;
  loadDiscover();
});

loadMoreBtn.addEventListener("click", () => {
  state.page += 1;
  loadGrid(true);
});

