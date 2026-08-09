const state = {
  type: "movie", // "movie", "tv" ou "anime" (séries/filmes japoneses de animação, servidos via /tv ou /movie)
  query: "",
  view: "discover", // discover | watchlist | stats
  listTab: "towatch", // towatch | watching | watched
  watchlistCategory: "all", // all | movie | tv | anime
  extrasTab: "lists", // lists | classics | quiz
  genres: { movie: {}, tv: {} },
  authMode: "login", // login | register
  genreFilter: "",
  providerFilter: "",
  sortFilter: "popularity.desc",
  page: 1,
  totalPages: 1,
  apiConfigured: null,
};

// ---------- Elementos ----------
const grid = document.getElementById("grid");
const loading = document.getElementById("loading");
const sectionTitle = document.getElementById("section-title");
const apiKeyWarning = document.getElementById("api-key-warning");
const searchForm = document.getElementById("search-form");
const searchInput = document.getElementById("search-input");
const typeTabs = document.getElementById("type-tabs");
const navLinks = document.querySelectorAll(".nav-link");

const modalOverlay = document.getElementById("modal-overlay");
const modalContent = document.getElementById("modal-content");
const modalClose = document.getElementById("modal-close");

const authBtn = document.getElementById("auth-btn");
const userMenu = document.getElementById("user-menu");
const userAvatar = document.getElementById("user-avatar");
const userDropdown = document.getElementById("user-dropdown");
const userNameLabel = document.getElementById("user-name-label");
const logoutBtn = document.getElementById("logout-btn");
const calendarIconBtn = document.getElementById("calendar-icon-btn");
const notifyIconBtn = document.getElementById("notify-icon-btn");
const logo = document.querySelector(".logo");

const authOverlay = document.getElementById("auth-overlay");
const authClose = document.getElementById("auth-close");
const authForm = document.getElementById("auth-form");
const authTitle = document.getElementById("auth-title");
const authUsername = document.getElementById("auth-username");
const authPassword = document.getElementById("auth-password");
const authError = document.getElementById("auth-error");
const authSubmit = document.getElementById("auth-submit");
const authSwitchText = document.getElementById("auth-switch-text");
const authSwitchBtn = document.getElementById("auth-switch-btn");

const editProfileBtn = document.getElementById("edit-profile-btn");
const profileOverlay = document.getElementById("profile-overlay");
const profileClose = document.getElementById("profile-close");
const profileForm = document.getElementById("profile-form");
const profileUsername = document.getElementById("profile-username");
const profilePassword = document.getElementById("profile-password");
const profileError = document.getElementById("profile-error");
const deleteAccountBtn = document.getElementById("delete-account-btn");
const profileAvatarPreview = document.getElementById("profile-avatar-preview");
const profileAvatarInput = document.getElementById("profile-avatar-input");
const profileAvatarRemove = document.getElementById("profile-avatar-remove");

const searchSuggestions = document.getElementById("search-suggestions");
const randomPickBtn = document.getElementById("random-pick-btn");
const exportDataBtn = document.getElementById("export-data-btn");
const importDataBtn = document.getElementById("import-data-btn");
const importFileInput = document.getElementById("import-file-input");

const hero = document.getElementById("hero");
const heroBackdrop = document.getElementById("hero-backdrop");
const heroTitle = document.getElementById("hero-title");
const heroOverview = document.getElementById("hero-overview");
const heroDetailsBtn = document.getElementById("hero-details-btn");
const heroWatchlistBtn = document.getElementById("hero-watchlist-btn");
const genreFilterSelect = document.getElementById("genre-filter");
const providerFilterSelect = document.getElementById("provider-filter");
const sortFilterSelect = document.getElementById("sort-filter");
const rowsContainer = document.getElementById("rows-container");
const loadMoreBtn = document.getElementById("load-more-btn");

const watchlistLoginRequired = document.getElementById("watchlist-login-required");
const watchlistContent = document.getElementById("watchlist-content");
const watchlistGrid = document.getElementById("watchlist-grid");
const shareListBtn = document.getElementById("share-list-btn");

shareListBtn.addEventListener("click", shareCurrentList);

// ---------- Tema claro/escuro ----------
// O tema já fica aplicado antes disto correr (script inline no <head>, para evitar o "flash"
// do tema errado); aqui só é preciso manter o botão e o localStorage sincronizados com isso.
const THEME_KEY = "cinelista_theme";
const themeToggleBtn = document.getElementById("theme-toggle-btn");

function updateThemeToggleUI(theme) {
  const isLight = theme === "light";
  themeToggleBtn.textContent = isLight ? "☀️" : "🌙";
  themeToggleBtn.title = isLight ? "Mudar para tema escuro" : "Mudar para tema claro";
  // A cor da barra do browser (mobile) segue o fundo do tema ativo, em vez de ficar sempre escura.
  document.querySelector('meta[name="theme-color"]').setAttribute("content", isLight ? "#F6F2E9" : "#0B0E14");
}

updateThemeToggleUI(document.documentElement.dataset.theme);

themeToggleBtn.addEventListener("click", () => {
  const next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
  document.documentElement.dataset.theme = next;
  localStorage.setItem(THEME_KEY, next);
  updateThemeToggleUI(next);
});

const statsLoginRequired = document.getElementById("stats-login-required");
const statsContent = document.getElementById("stats-content");

const classicsGrid = document.getElementById("classics-grid");
const playerOverlay = document.getElementById("player-overlay");
const playerFrame = document.getElementById("player-frame");
const playerClose = document.getElementById("player-close");
const playerTitle = document.getElementById("player-title");
const playerMeta = document.getElementById("player-meta");

// ---------- Clássicos de domínio público (Internet Archive) ----------
const CLASSIC_FILMS = [
  { id: "TheGreatTrainRobbery1903_201307", title: "O Grande Assalto ao Comboio", year: 1903, note: "Um dos primeiros filmes narrativos da história do cinema." },
  { id: "DasKabinettdesDoktorCaligariTheCabinetofDrCaligari", title: "O Gabinete do Dr. Caligari", year: 1919, note: "Marco do expressionismo alemão e do cinema de terror." },
  { id: "Nosferatu_DVD_quality", title: "Nosferatu", year: 1922, note: "O primeiro grande filme de vampiros da história." },
  { id: "The_General_Buster_Keaton", title: "O Comboio Maluco", year: 1926, note: "Comédia muda clássica de Buster Keaton." },
  { id: "Metropolis1927EnglishVersion", title: "Metrópolis", year: 1927, note: "Ficção científica pioneira de Fritz Lang." },
  { id: "his_girl_friday", title: "A Comédia da Vida", year: 1940, note: "Comédia clássica com Cary Grant." },
  { id: "dracula-1931-spanish", title: "Drácula (versão espanhola)", year: 1931, note: "Filmado em simultâneo com o Drácula original de 1931." },
  { id: "afarewelltoarms1932garycooper", title: "Adeus às Armas", year: 1932, note: "Drama de guerra com Gary Cooper." },
  { id: "Night.Of.The.Living.Dead_1080p", title: "A Noite dos Mortos-Vivos", year: 1968, note: "O clássico de zombies de George A. Romero." },
  { id: "plan-9-from-outer-space_202009", title: "Plano 9 do Espaço Sideral", year: 1959, note: "Cult clássico de ficção científica." },
];

function renderClassicsView() {
  classicsGrid.innerHTML = "";
  CLASSIC_FILMS.forEach((film) => {
    const card = document.createElement("div");
    card.className = "card";
    card.innerHTML = `
      <div class="card-poster-wrap">
        <img src="https://archive.org/services/img/${film.id}" alt="${film.title}" loading="lazy"
             onerror="this.src='https://placehold.co/500x750/171C27/5A6274?text=${encodeURIComponent(film.title)}'">
      </div>
      <div class="card-info">
        <div class="card-title">${film.title}</div>
        <div class="card-meta"><span>${film.year}</span><span class="rating">▶ Ver grátis</span></div>
      </div>
    `;
    card.addEventListener("click", () => openPlayer(film));
    classicsGrid.appendChild(card);
  });
}

function openPlayer(film) {
  playerFrame.src = `https://archive.org/embed/${film.id}`;
  playerTitle.textContent = `${film.title} (${film.year})`;
  playerMeta.textContent = film.note;
  playerOverlay.classList.remove("hidden");
}

function closePlayer() {
  playerOverlay.classList.add("hidden");
  playerFrame.src = "";
}

playerClose.addEventListener("click", closePlayer);
playerOverlay.addEventListener("click", (e) => {
  if (e.target === playerOverlay) closePlayer();
});

// ---------- Quiz "Adivinha o Filme" ----------
const quizState = { pool: [], score: 0, total: 0, started: false };

function initQuizIfNeeded() {
  if (!quizState.started) {
    quizState.started = true;
    loadQuizQuestion();
  }
}

async function loadQuizQuestion() {
  const container = document.getElementById("quiz-container");
  container.innerHTML = `<div class="loading">A carregar...</div>`;

  try {
    if (quizState.pool.length < 4) {
      const page = Math.floor(Math.random() * 15) + 1;
      const data = await tmdbFetch("/movie/popular", { page });
      quizState.pool = (data.results || []).filter((m) => m.poster_path);
    }

    const pool = [...quizState.pool];
    const picks = [];
    while (picks.length < 4 && pool.length) {
      const idx = Math.floor(Math.random() * pool.length);
      picks.push(pool.splice(idx, 1)[0]);
    }
    quizState.pool = quizState.pool.filter((m) => !picks.includes(m));

    const correct = picks[Math.floor(Math.random() * picks.length)];
    const quizImagePath = await pickQuizImagePath(correct);
    renderQuizQuestion(correct, picks, quizImagePath);
  } catch (err) {
    container.innerHTML = `<div class="empty-state">Erro ao carregar o quiz. Verifica a tua API key.</div>`;
    console.error(err);
  }
}

// Os posters da TMDb costumam ter o título do filme desenhado na própria arte — mostrar isso
// tornava o quiz trivial (bastava ler a imagem, não era preciso reconhecer o filme). Preferimos
// por isso a variante "textless" do poster (arte internacional sem texto, iso_639_1 nulo) e,
// na falta dela, uma imagem de cena (backdrop, sem branding nenhum); só como último recurso —
// filme sem imagens alternativas — é que se usa mesmo o poster normal.
async function pickQuizImagePath(movie) {
  try {
    const images = await tmdbFetch(`/movie/${movie.id}/images`);
    const textlessPoster = (images.posters || []).find((p) => !p.iso_639_1);
    if (textlessPoster) return textlessPoster.file_path;
  } catch (err) {
    console.error(err);
  }
  return movie.backdrop_path || movie.poster_path;
}

function renderQuizQuestion(correct, options, imagePath) {
  const container = document.getElementById("quiz-container");
  const shuffled = [...options].sort(() => Math.random() - 0.5);

  container.innerHTML = `
    <div class="quiz-score">Pontuação: ${quizState.score} / ${quizState.total}</div>
    <img class="quiz-poster" src="${posterUrl(imagePath)}" alt="Imagem do filme a adivinhar">
    <div class="quiz-options">
      ${shuffled
        .map((m) => `<button class="quiz-option-btn" data-id="${m.id}" data-correct="${m.id === correct.id}">${m.title}</button>`)
        .join("")}
    </div>
    <button id="quiz-next-btn" class="btn-primary quiz-next-btn hidden">Próxima pergunta →</button>
  `;

  container.querySelectorAll(".quiz-option-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const isCorrect = btn.dataset.correct === "true";
      quizState.total += 1;
      if (isCorrect) quizState.score += 1;

      container.querySelectorAll(".quiz-option-btn").forEach((b) => {
        b.disabled = true;
        if (b.dataset.correct === "true") b.classList.add("correct");
        else if (b === btn) b.classList.add("wrong");
      });

      container.querySelector(".quiz-score").textContent = `Pontuação: ${quizState.score} / ${quizState.total}`;
      document.getElementById("quiz-next-btn").classList.remove("hidden");
    });
  });

  document.getElementById("quiz-next-btn").addEventListener("click", loadQuizQuestion);
}

// ---------- Listas curadas ----------
const CURATED_LISTS = [
  {
    title: "Cinema Português",
    desc: "O melhor da produção nacional, dos clássicos aos mais recentes.",
    endpoint: "/discover/movie",
    params: { with_origin_country: "PT", sort_by: "popularity.desc" },
  },
  {
    title: "Noites de Terror",
    desc: "Para quem gosta de passar medo.",
    endpoint: "/discover/movie",
    params: { with_genres: "27", sort_by: "vote_average.desc", "vote_count.gte": 300 },
  },
  {
    title: "Para Ver em Família",
    desc: "Filmes para toda a gente, do pequeno ao avô.",
    endpoint: "/discover/movie",
    params: { with_genres: "10751", sort_by: "popularity.desc" },
  },
  {
    title: "Maratona de Ficção Científica",
    desc: "Viagens a outros mundos e futuros possíveis.",
    endpoint: "/discover/movie",
    params: { with_genres: "878", sort_by: "vote_average.desc", "vote_count.gte": 500 },
  },
  {
    title: "Cult Classics",
    desc: "Filmes que se tornaram fenómenos de culto ao longo dos anos.",
    ids: [680, 115, 141, 627, 185, 278],
  },
];

// Parâmetros que restringem o /discover a animação japonesa, usados pela aba "Animes"
// dentro do Descobrir (mistura séries e filmes através da mesma vista de tipo).
const ANIME_PARAMS = { with_genres: "16", with_original_language: "ja", include_adult: false };
function isAnimeResult(r) {
  return r.original_language === "ja" && (r.genre_ids || []).includes(16);
}

async function renderCuratedLists() {
  const container = document.getElementById("curated-lists-container");
  container.innerHTML = "";

  for (const list of CURATED_LISTS) {
    const section = document.createElement("div");
    section.className = "curated-list-section";
    section.innerHTML = `
      <div class="curated-list-header">
        <div class="curated-list-title">${list.title}</div>
        <div class="curated-list-desc">${list.desc}</div>
      </div>
      <div class="row-scroll">${skeletonCards(6)}</div>
    `;
    container.appendChild(section);

    try {
      let results;
      if (list.ids) {
        const movies = await Promise.all(list.ids.map((id) => tmdbFetch(`/movie/${id}`)));
        results = movies;
      } else {
        const data = await tmdbFetch(list.endpoint, list.params);
        results = data.results || [];
      }
      renderGrid(section.querySelector(".row-scroll"), results.slice(0, 12), "movie");
    } catch (err) {
      section.remove();
      console.error(err);
    }
  }
}

// ---------- Comentários / reviews partilhados (Supabase) ----------
function hasValidSupabase() {
  return (
    typeof SUPABASE_URL === "string" &&
    SUPABASE_URL &&
    SUPABASE_URL !== "COLA_AQUI_O_TEU_SUPABASE_URL" &&
    typeof SUPABASE_ANON_KEY === "string" &&
    SUPABASE_ANON_KEY &&
    SUPABASE_ANON_KEY !== "COLA_AQUI_A_TUA_ANON_KEY"
  );
}

let supabaseClient = null;
function getSupabaseClient() {
  if (!hasValidSupabase()) return null;
  if (!supabaseClient) supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  return supabaseClient;
}

async function loadComments(movieId, type) {
  const client = getSupabaseClient();
  if (!client) return null;
  const { data, error } = await client
    .from("comments")
    .select("*")
    .eq("movie_id", movieId)
    .eq("media_type", type)
    .order("created_at", { ascending: false });
  if (error) {
    console.error(error);
    return [];
  }
  return data;
}

async function submitComment(movieId, type, author, body, rating) {
  const client = getSupabaseClient();
  if (!client) return { ok: false };
  const { error } = await client
    .from("comments")
    .insert({ movie_id: movieId, media_type: type, author, body, rating: rating || null });
  if (error) {
    console.error(error);
    return { ok: false, error: error.message };
  }
  return { ok: true };
}

function renderComments(containerId, comments) {
  const container = document.getElementById(containerId);
  if (comments === null) {
    container.innerHTML = `<p class="providers-empty">Comentários indisponíveis — configura o Supabase em <code>supabase-config.js</code>.</p>`;
    return;
  }
  if (!comments.length) {
    container.innerHTML = `<p class="providers-empty">Ainda sem comentários. Sê o primeiro a partilhar a tua opinião.</p>`;
    return;
  }
  container.innerHTML = comments
    .map((c) => {
      const date = new Date(c.created_at).toLocaleDateString("pt-PT");
      const stars = c.rating ? `<span class="comment-rating">${"★".repeat(c.rating)}${"☆".repeat(5 - c.rating)}</span>` : "";
      return `
        <div class="comment-item">
          <div class="comment-header">
            <span class="comment-author">${escapeHtml(c.author)}</span>
            ${stars}
            <span class="comment-date">${date}</span>
          </div>
          <p class="comment-body">${escapeHtml(c.body)}</p>
        </div>
      `;
    })
    .join("");
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

// ---------- Listas partilháveis ----------
async function shareCurrentList() {
  if (!hasValidSupabase()) {
    alert("Partilha de listas indisponível — configura o Supabase em supabase-config.js.");
    return;
  }
  const data = getCurrentUserData();
  const items = state.listTab === "towatch" ? data.watchlist : data.watched;
  if (!items.length) {
    alert("A tua lista está vazia — adiciona alguns títulos primeiro.");
    return;
  }

  const label = state.listTab === "towatch" ? "Por ver" : "Vistos";
  const title = `${getCurrentUsername()} - ${label}`;
  const compactItems = items.map((i) => ({ id: i.id, type: i.type, title: i.title, poster_path: i.poster_path }));

  const client = getSupabaseClient();
  const { data: inserted, error } = await client
    .from("shared_lists")
    .insert({ title, author: getCurrentUsername(), items: compactItems })
    .select()
    .single();

  if (error) {
    console.error(error);
    alert("Não foi possível criar o link de partilha. Tenta novamente.");
    return;
  }

  const url = `${location.origin}${location.pathname}?list=${inserted.id}`;
  try {
    await navigator.clipboard.writeText(url);
    alert(`Link copiado para a área de transferência:\n${url}`);
  } catch {
    prompt("Copia o link da tua lista partilhada:", url);
  }
}

async function loadSharedListFromUrl() {
  const params = new URLSearchParams(location.search);
  const listId = params.get("list");
  if (!listId || !hasValidSupabase()) return;

  const client = getSupabaseClient();
  const { data, error } = await client.from("shared_lists").select("*").eq("id", listId).single();

  if (error || !data) {
    console.error(error);
    return;
  }

  document.getElementById("shared-list-title").textContent = data.title;
  document.getElementById("shared-list-author").textContent = `Partilhada por ${data.author}`;
  renderGrid(document.getElementById("shared-list-grid"), data.items, null);

  document.querySelectorAll(".nav-link, #type-tabs, #search-form").forEach((el) => el.classList.add("hidden"));
  document.querySelectorAll(".view").forEach((v) => v.classList.remove("active"));
  document.getElementById("view-shared").classList.add("active");
}

// ---------- Partilha com imagem (cartão gerado em canvas) ----------
// Desenha um cartão vertical (poster + título + avaliação + marca CineLista) e usa a Web Share
// API (com ficheiro de imagem) quando disponível; sem isso, cai para download da imagem.
function loadImageForCanvas(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

async function shareItemCard(item, userRating) {
  const shareBtn = document.getElementById("modal-share-btn");
  const originalLabel = shareBtn.textContent;
  shareBtn.textContent = "A gerar imagem...";
  shareBtn.disabled = true;

  try {
    const width = 800;
    const height = 1150;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");

    // Fundo, para o caso do poster não carregar (CORS/offline)
    ctx.fillStyle = "#0B0E14";
    ctx.fillRect(0, 0, width, height);

    try {
      const poster = await loadImageForCanvas(posterUrl(item.poster_path));
      ctx.drawImage(poster, 0, 0, width, height - 190);
    } catch (err) {
      console.error(err);
    }

    const gradient = ctx.createLinearGradient(0, height - 320, 0, height);
    gradient.addColorStop(0, "rgba(11,14,20,0)");
    gradient.addColorStop(1, "#0B0E14");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, height - 320, width, 320);

    ctx.textAlign = "left";
    ctx.fillStyle = "#F5F5F0";
    ctx.font = "700 44px Inter, sans-serif";
    wrapCanvasText(ctx, item.title, 36, height - 190, width - 72, 50);

    ctx.fillStyle = "#C8FA3C";
    ctx.font = "600 30px Inter, sans-serif";
    const year = (item.release_date || "").slice(0, 4);
    const ratingLine = `★ ${item.vote_average ? item.vote_average.toFixed(1) : "-"}  ·  ${year || "-"}`;
    ctx.fillText(ratingLine, 36, height - 95);

    if (userRating) {
      ctx.fillStyle = "#F5F5F0";
      ctx.font = "28px Inter, sans-serif";
      ctx.fillText(`A minha nota: ${"★".repeat(userRating)}${"☆".repeat(5 - userRating)}`, 36, height - 55);
    }

    ctx.fillStyle = "rgba(245,245,240,0.7)";
    ctx.font = "600 24px Inter, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText("CineLista", width - 36, 46);

    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
    if (!blob) throw new Error("Não foi possível gerar a imagem.");

    const file = new File([blob], `cinelista-${item.id}.png`, { type: "image/png" });
    const shareText = `${item.title} — a ver na CineLista`;

    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: item.title, text: shareText });
    } else {
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `cinelista-${item.id}.png`;
      a.click();
      URL.revokeObjectURL(url);
      alert("Imagem descarregada — a partilha direta não é suportada neste navegador.");
    }
  } catch (err) {
    if (err.name !== "AbortError") {
      console.error(err);
      alert("Não foi possível gerar a imagem de partilha.");
    }
  } finally {
    shareBtn.textContent = originalLabel;
    shareBtn.disabled = false;
  }
}

function wrapCanvasText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(" ");
  let line = "";
  const lines = [];
  words.forEach((word) => {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  });
  if (line) lines.push(line);
  const startY = y - (lines.length - 1) * lineHeight;
  lines.slice(0, 3).forEach((l, i) => ctx.fillText(l, x, startY + i * lineHeight));
}

// ---------- Anúncios (Google AdSense) ----------
// Auto ads trata da colocação automática sozinha (incluindo o próprio banner de consentimento
// RGPD, gerido na conta AdSense) — mas por isso o <script> tem de ser carregado dinamicamente
// aqui, em vez de estático no <head>, para conseguirmos decidir antes se a conta com sessão
// iniciada é a do dono do site e saltá-lo.
const ADSENSE_CLIENT = "ca-pub-1541358906058299";
// Esta conta nunca vê nem carrega anúncios — evita cliques/impressões acidentais nos teus
// próprios anúncios enquanto testas o site (o que a Google pode ler como tráfego inválido).
const ADSENSE_OWNER_USERNAME = "Forreca05";

function isAdsOwnerAccount() {
  return getCurrentUsername() === ADSENSE_OWNER_USERNAME;
}

// Injeta o script do AdSense (Auto ads incluído) — chamado uma única vez no arranque, exceto
// se tiveres sessão iniciada com a conta do dono do site.
function loadAdSenseScript() {
  if (!ADSENSE_CLIENT || isAdsOwnerAccount() || document.querySelector("script[data-adsense]")) return;
  const script = document.createElement("script");
  script.async = true;
  script.crossOrigin = "anonymous";
  script.dataset.adsense = "true";
  script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`;
  document.head.appendChild(script);
}

// ---------- TMDb (via proxy /api/tmdb — a key nunca chega ao browser) ----------
const TMDB_IMAGE_URL = "https://image.tmdb.org/t/p/w500";
const TMDB_BACKDROP_URL = "https://image.tmdb.org/t/p/original";

function hasValidApiKey() {
  return state.apiConfigured === true;
}

async function checkApiConfigured() {
  try {
    const res = await fetch("/api/status");
    const data = await res.json();
    state.apiConfigured = !!data.configured;
  } catch (err) {
    state.apiConfigured = false;
    console.error(err);
  }
}

async function tmdbFetch(path, params = {}) {
  const url = new URL("/api/tmdb", location.origin);
  url.searchParams.set("path", path);
  Object.entries(params).forEach(([key, value]) => url.searchParams.set(key, value));
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Erro TMDb: ${res.status}`);
  return res.json();
}

function posterUrl(path) {
  return path ? `${TMDB_IMAGE_URL}${path}` : "https://placehold.co/500x750/171C27/5A6274?text=Sem+Imagem";
}

async function loadGenres() {
  if (!hasValidApiKey()) return;
  try {
    const [movieGenres, tvGenres] = await Promise.all([
      tmdbFetch("/genre/movie/list"),
      tmdbFetch("/genre/tv/list"),
    ]);
    movieGenres.genres.forEach((g) => (state.genres.movie[g.id] = g.name));
    tvGenres.genres.forEach((g) => (state.genres.tv[g.id] = g.name));
  } catch (err) {
    console.error(err);
  }
}

// ---------- Contas / armazenamento local ----------
const USERS_KEY = "cinelista_users";
const CURRENT_USER_KEY = "cinelista_current_user";

function getUsers() {
  return JSON.parse(localStorage.getItem(USERS_KEY) || "{}");
}

function saveUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function getCurrentUsername() {
  return localStorage.getItem(CURRENT_USER_KEY);
}

function setCurrentUsername(username) {
  if (username) localStorage.setItem(CURRENT_USER_KEY, username);
  else localStorage.removeItem(CURRENT_USER_KEY);
}

function isLoggedIn() {
  return !!getCurrentUsername();
}

function getCurrentUserData() {
  const username = getCurrentUsername();
  if (!username) return null;
  const users = getUsers();
  return users[username];
}

function updateUserData(mutatorFn) {
  const username = getCurrentUsername();
  if (!username) return;
  const users = getUsers();
  mutatorFn(users[username]);
  saveUsers(users);
}

function registerUser(username, password) {
  const users = getUsers();
  if (users[username]) return { ok: false, error: "Esse nome de utilizador já existe." };
  users[username] = { password, watchlist: [], watched: [], avatar: null, createdAt: Date.now() };
  saveUsers(users);
  setCurrentUsername(username);
  return { ok: true };
}

function loginUser(username, password) {
  const users = getUsers();
  const user = users[username];
  if (!user || user.password !== password) {
    return { ok: false, error: "Utilizador ou palavra-passe incorretos." };
  }
  setCurrentUsername(username);
  return { ok: true };
}

function logoutUser() {
  setCurrentUsername(null);
  refreshAuthUI();
  showView("discover");
}

// avatarChange: undefined = não mexer, null = remover foto, string (dataURL) = nova foto
function updateProfile(oldUsername, newUsername, newPassword, avatarChange) {
  const users = getUsers();
  if (newUsername !== oldUsername) {
    if (!newUsername) return { ok: false, error: "O nome de utilizador não pode ficar vazio." };
    if (users[newUsername]) return { ok: false, error: "Esse nome de utilizador já existe." };
    users[newUsername] = users[oldUsername];
    delete users[oldUsername];
  }
  if (newPassword) users[newUsername].password = newPassword;
  if (avatarChange !== undefined) users[newUsername].avatar = avatarChange;
  saveUsers(users);
  if (newUsername !== oldUsername) setCurrentUsername(newUsername);
  return { ok: true };
}

// Redimensiona e recorta a imagem para um quadrado pequeno antes de guardar em localStorage
function resizeImageFile(file, size = 160) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const side = Math.min(img.width, img.height);
        const sx = (img.width - side) / 2;
        const sy = (img.height - side) / 2;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        canvas.getContext("2d").drawImage(img, sx, sy, side, side, 0, 0, size, size);
        resolve(canvas.toDataURL("image/jpeg", 0.85));
      };
      img.onerror = () => reject(new Error("Imagem inválida."));
      img.src = reader.result;
    };
    reader.onerror = () => reject(new Error("Não foi possível ler o ficheiro."));
    reader.readAsDataURL(file);
  });
}

function renderAvatarEl(el, avatarUrl, username) {
  if (avatarUrl) {
    el.style.backgroundImage = `url("${avatarUrl}")`;
    el.textContent = "";
  } else {
    el.style.backgroundImage = "";
    el.textContent = (username || "?").charAt(0);
  }
}

function deleteAccount(username) {
  const users = getUsers();
  delete users[username];
  saveUsers(users);
  setCurrentUsername(null);
}

// ---------- UI de autenticação ----------
function refreshAuthUI() {
  if (isLoggedIn()) {
    authBtn.classList.add("hidden");
    userMenu.classList.remove("hidden");
    calendarIconBtn.classList.remove("hidden");
    notifyIconBtn.classList.remove("hidden");
    updateNotifyIcon();
    const username = getCurrentUsername();
    renderAvatarEl(userAvatar, getCurrentUserData()?.avatar, username);
    userNameLabel.textContent = username;
  } else {
    authBtn.classList.remove("hidden");
    userMenu.classList.add("hidden");
    userDropdown.classList.add("hidden");
    calendarIconBtn.classList.add("hidden");
    notifyIconBtn.classList.add("hidden");
  }
  // Só carrega o AdSense se a conta ativa (ou nenhuma) não for a do dono do site — chamado aqui
  // porque refreshAuthUI() corre sempre que o estado de sessão muda (login, logout, arranque).
  loadAdSenseScript();
}

calendarIconBtn.addEventListener("click", () => showView("calendar"));

// ---------- Notificações locais de novos episódios ----------
// Sem servidor push, só conseguimos avisar enquanto a app está aberta no browser: ao iniciar
// (uma vez por dia, no máximo) verificamos se alguma série da watchlist estreia episódio hoje.
const NOTIFIED_EPISODES_KEY = "cinelista_notified_episodes";
const NOTIFY_LAST_CHECK_KEY = "cinelista_notify_last_check";

function updateNotifyIcon() {
  if (!("Notification" in window)) {
    notifyIconBtn.classList.add("hidden");
    return;
  }
  const granted = Notification.permission === "granted";
  notifyIconBtn.textContent = granted ? "🔔" : "🔕";
  notifyIconBtn.title = granted
    ? "Notificações de novos episódios ativas"
    : "Ativar notificações de novos episódios";
}

async function checkAndNotifyUpcomingEpisodes(force = false) {
  if (!("Notification" in window) || Notification.permission !== "granted" || !isLoggedIn()) return;

  const todayKey = new Date().toISOString().slice(0, 10);
  if (!force && localStorage.getItem(NOTIFY_LAST_CHECK_KEY) === todayKey) return;
  localStorage.setItem(NOTIFY_LAST_CHECK_KEY, todayKey);

  const shows = getTrackedTvShows();
  if (!shows.length) return;

  const notified = new Set(JSON.parse(localStorage.getItem(NOTIFIED_EPISODES_KEY) || "[]"));

  try {
    const details = await Promise.all(shows.map((s) => tmdbFetch(`/tv/${s.id}`).catch(() => null)));
    details.forEach((d, i) => {
      const next = d?.next_episode_to_air;
      if (!next?.air_date || next.air_date !== todayKey) return;
      const key = `${shows[i].id}-S${next.season_number}E${next.episode_number}`;
      if (notified.has(key)) return;
      notified.add(key);
      new Notification(`${shows[i].title} — novo episódio hoje`, {
        body: `T${next.season_number}E${next.episode_number}${next.name ? ` — "${next.name}"` : ""}`,
        icon: "icons/icon-192.png",
      });
    });
    localStorage.setItem(NOTIFIED_EPISODES_KEY, JSON.stringify([...notified]));
  } catch (err) {
    console.error(err);
  }
}

notifyIconBtn.addEventListener("click", async () => {
  if (!("Notification" in window)) return;
  if (Notification.permission === "denied") {
    alert("As notificações estão bloqueadas nas definições do navegador para este site.");
    return;
  }
  if (Notification.permission === "default") {
    await Notification.requestPermission();
    updateNotifyIcon();
    if (Notification.permission === "granted") {
      new Notification("CineLista", { body: "Notificações ativas — avisamos-te quando estrear um episódio novo de uma série na tua watchlist." });
      checkAndNotifyUpcomingEpisodes(true);
    }
    return;
  }
  alert("Notificações já ativas. Vais ser avisado quando uma série da tua watchlist tiver um episódio novo hoje (enquanto tiveres a CineLista aberta no navegador).");
});

logo.addEventListener("click", () => {
  showView("discover");
  window.scrollTo({ top: 0, behavior: "smooth" });
});

function openAuthModal(mode = "login") {
  state.authMode = mode;
  applyAuthMode();
  authError.classList.add("hidden");
  authForm.reset();
  authOverlay.classList.remove("hidden");
}

function closeAuthModal() {
  authOverlay.classList.add("hidden");
}

function applyAuthMode() {
  if (state.authMode === "login") {
    authTitle.textContent = "Entrar";
    authSubmit.textContent = "Entrar";
    authSwitchText.textContent = "Ainda não tens conta?";
    authSwitchBtn.textContent = "Regista-te";
  } else {
    authTitle.textContent = "Criar conta";
    authSubmit.textContent = "Registar";
    authSwitchText.textContent = "Já tens conta?";
    authSwitchBtn.textContent = "Entra";
  }
}

authSwitchBtn.addEventListener("click", () => {
  state.authMode = state.authMode === "login" ? "register" : "login";
  applyAuthMode();
  authError.classList.add("hidden");
});

authBtn.addEventListener("click", () => openAuthModal("login"));
authClose.addEventListener("click", closeAuthModal);
authOverlay.addEventListener("click", (e) => {
  if (e.target === authOverlay) closeAuthModal();
});

authForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const username = authUsername.value.trim();
  const password = authPassword.value;
  if (!username || !password) return;

  const result =
    state.authMode === "login" ? loginUser(username, password) : registerUser(username, password);

  if (!result.ok) {
    authError.textContent = result.error;
    authError.classList.remove("hidden");
    return;
  }

  closeAuthModal();
  refreshAuthUI();
  refreshCurrentView();
});

userAvatar.addEventListener("click", () => {
  userDropdown.classList.toggle("hidden");
});

document.addEventListener("click", (e) => {
  if (!userMenu.contains(e.target)) userDropdown.classList.add("hidden");
});

logoutBtn.addEventListener("click", logoutUser);

document.getElementById("view-profile-btn").addEventListener("click", () => {
  userDropdown.classList.add("hidden");
  showView("profile");
});

let pendingAvatar; // undefined = sem alterações, null = remover foto, string (dataURL) = nova foto

editProfileBtn.addEventListener("click", () => {
  userDropdown.classList.add("hidden");
  profileUsername.value = getCurrentUsername();
  profilePassword.value = "";
  profileError.classList.add("hidden");
  pendingAvatar = undefined;
  const currentAvatar = getCurrentUserData()?.avatar;
  renderAvatarEl(profileAvatarPreview, currentAvatar, getCurrentUsername());
  profileAvatarRemove.classList.toggle("hidden", !currentAvatar);
  profileOverlay.classList.remove("hidden");
});

profileAvatarInput.addEventListener("change", async () => {
  const file = profileAvatarInput.files[0];
  if (!file) return;
  try {
    pendingAvatar = await resizeImageFile(file);
    renderAvatarEl(profileAvatarPreview, pendingAvatar, profileUsername.value);
    profileAvatarRemove.classList.remove("hidden");
  } catch (err) {
    alert("Não foi possível carregar essa imagem.");
    console.error(err);
  } finally {
    profileAvatarInput.value = "";
  }
});

profileAvatarRemove.addEventListener("click", () => {
  pendingAvatar = null;
  renderAvatarEl(profileAvatarPreview, null, profileUsername.value);
  profileAvatarRemove.classList.add("hidden");
});

function closeProfileModal() {
  profileOverlay.classList.add("hidden");
}

profileClose.addEventListener("click", closeProfileModal);
profileOverlay.addEventListener("click", (e) => {
  if (e.target === profileOverlay) closeProfileModal();
});

profileForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const oldUsername = getCurrentUsername();
  const newUsername = profileUsername.value.trim();
  const newPassword = profilePassword.value;

  const result = updateProfile(oldUsername, newUsername, newPassword, pendingAvatar);
  if (!result.ok) {
    profileError.textContent = result.error;
    profileError.classList.remove("hidden");
    return;
  }

  closeProfileModal();
  refreshAuthUI();
});

deleteAccountBtn.addEventListener("click", () => {
  if (!confirm("Tens a certeza que queres eliminar a tua conta? Isto apaga a tua watchlist, histórico e notas para sempre.")) return;
  deleteAccount(getCurrentUsername());
  closeProfileModal();
  refreshAuthUI();
  showView("discover");
});

exportDataBtn.addEventListener("click", () => {
  const username = getCurrentUsername();
  const data = getCurrentUserData();
  const blob = new Blob([JSON.stringify({ username, watchlist: data.watchlist, watched: data.watched }, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `cinelista-${username}.json`;
  a.click();
  URL.revokeObjectURL(url);
});

importDataBtn.addEventListener("click", () => importFileInput.click());

importFileInput.addEventListener("change", async () => {
  const file = importFileInput.files[0];
  if (!file) return;
  try {
    const parsed = JSON.parse(await file.text());
    updateUserData((user) => {
      user.watchlist = Array.isArray(parsed.watchlist) ? parsed.watchlist : user.watchlist;
      user.watched = Array.isArray(parsed.watched) ? parsed.watched : user.watched;
    });
    refreshCurrentView();
  } catch (err) {
    alert("Ficheiro inválido.");
    console.error(err);
  } finally {
    importFileInput.value = "";
  }
});

// ---------- Navegação entre vistas ----------
// Guarda-se a última vista visitada para o reload voltar a ela, em vez de saltar sempre para
// o Descobrir — "shared" fica de fora de propósito (é ativada diretamente por loadSharedListFromUrl
// a partir de um link com ?list=, nunca por showView, por isso nunca aqui chega a ser gravada).
const LAST_VIEW_KEY = "cinelista_last_view";
const RESTORABLE_VIEWS = ["discover", "watchlist", "extras", "stats", "profile", "calendar"];

function showView(viewName) {
  state.view = viewName;
  localStorage.setItem(LAST_VIEW_KEY, viewName);
  document.querySelectorAll(".view").forEach((v) => v.classList.remove("active"));
  document.getElementById(`view-${viewName}`).classList.add("active");

  navLinks.forEach((link) => link.classList.toggle("active", link.dataset.view === viewName));

  typeTabs.classList.toggle("hidden", viewName !== "discover");
  searchForm.classList.toggle("hidden", viewName !== "discover");

  refreshCurrentView();
}

function refreshCurrentView() {
  if (state.view === "discover") loadDiscover();
  else if (state.view === "watchlist") renderWatchlistView();
  else if (state.view === "stats") renderStatsView();
  else if (state.view === "profile") renderProfileView();
  else if (state.view === "extras") renderExtrasView();
  else if (state.view === "calendar") renderCalendarView();
}

navLinks.forEach((link) => {
  link.addEventListener("click", () => showView(link.dataset.view));
});

// ---------- Vista: Extras (Coleções / Clássicos Grátis / Quiz) ----------
document.querySelectorAll("#extras-tabs .tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    state.extrasTab = btn.dataset.extra;
    renderExtrasView();
  });
});

function renderExtrasView() {
  document.querySelectorAll("#extras-tabs .tab-btn").forEach((b) => b.classList.toggle("active", b.dataset.extra === state.extrasTab));
  document.querySelectorAll(".extras-panel").forEach((p) => p.classList.toggle("hidden", p.id !== `extras-${state.extrasTab}`));

  if (state.extrasTab === "lists") renderCuratedLists();
  else if (state.extrasTab === "classics") renderClassicsView();
  else if (state.extrasTab === "quiz") initQuizIfNeeded();
}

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

// ---------- Renderização de cartões ----------
// Só a vista "A Minha Lista" precisa de se voltar a desenhar por completo ao clicar num botão
// de um cartão — é a própria lista a mudar de conteúdo (o item sai do "Por ver", por exemplo).
// Nas restantes vistas (Descobrir, Coleções, ficha...) o cartão continua visível na mesma, por
// isso basta atualizar o ícone do próprio botão em vez de voltar a pedir tudo à TMDb — evitava-se
// um "reload" visível (skeletons a piscar) só para trocar um "+" por um "✓".
function refreshAfterCardAction(item) {
  if (state.view === "watchlist") {
    refreshCurrentView();
    return;
  }
  if (state.view === "discover") renderContinueWatching();
  if (String(hero.dataset.id) === String(item.id)) {
    heroWatchlistBtn.textContent = isInWatchlist(item.id, item.type) ? "✓ Na watchlist" : "+ Watchlist";
  }
}

function renderGrid(container, items, type, options = {}) {
  container.innerHTML = "";
  if (!items.length) {
    container.innerHTML = `<div class="empty-state">Sem resultados.</div>`;
    return;
  }
  items.forEach((raw) => {
    const item = raw.type ? raw : itemFromApiResult(raw, type);
    const title = item.title;
    const date = (item.release_date || "").slice(0, 4);
    const rating = item.vote_average ? item.vote_average.toFixed(1) : "-";
    const inWatchlist = isInWatchlist(item.id, item.type);
    const watched = isWatched(item.id, item.type);

    const card = document.createElement("div");
    card.className = "card";

    const userRatingHtml =
      watched && raw.rating
        ? `<div class="card-user-rating">${"★".repeat(raw.rating)}${"☆".repeat(5 - raw.rating)}</div>`
        : "";
    const noteHtml = watched && raw.note ? `<div class="card-note">"${raw.note}"</div>` : "";
    const progressHtml =
      item.type === "tv" && raw.episodes && raw.totalEpisodes && !isEntryFullyWatched(raw)
        ? `<div class="card-progress">A ver — ${raw.episodes.length}/${raw.totalEpisodes} episódios</div>`
        : "";

    card.innerHTML = `
      <div class="card-poster-wrap">
        <img src="${posterUrl(item.poster_path)}" alt="${title}" loading="lazy">
        <div class="card-actions">
          <button class="icon-btn watchlist-btn ${inWatchlist ? "active" : ""}" title="Watchlist">${inWatchlist ? "✓" : "+"}</button>
          <button class="icon-btn watched-btn ${watched ? "active" : ""}" title="Visto">👁</button>
          ${options.removable ? `<button class="icon-btn remove" title="Remover">✕</button>` : ""}
        </div>
      </div>
      <div class="card-info">
        <div class="card-title">${title}</div>
        <div class="card-meta">
          <span>${date || "-"}</span>
          <span class="rating">★ ${rating}</span>
        </div>
        ${userRatingHtml}
        ${noteHtml}
        ${progressHtml}
      </div>
    `;

    card.querySelector(".card-poster-wrap img").addEventListener("click", () => openModal(item.id, item.type));

    card.querySelector(".watchlist-btn").addEventListener("click", (e) => {
      e.stopPropagation();
      toggleWatchlist(item);
      const btn = e.currentTarget;
      const active = isInWatchlist(item.id, item.type);
      btn.classList.toggle("active", active);
      btn.textContent = active ? "✓" : "+";
      refreshAfterCardAction(item);
    });

    card.querySelector(".watched-btn").addEventListener("click", (e) => {
      e.stopPropagation();
      toggleWatched(item);
      const btn = e.currentTarget;
      btn.classList.toggle("active", isWatched(item.id, item.type));
      refreshAfterCardAction(item);
    });

    if (options.removable) {
      card.querySelector(".remove").addEventListener("click", (e) => {
        e.stopPropagation();
        options.onRemove(item);
        refreshCurrentView();
      });
    }

    container.appendChild(card);
  });
}

// ---------- Vista: Descobrir ----------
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
        <img src="${posterUrl(item.poster_path)}" alt="${item.title}" loading="lazy">
        <button class="icon-btn watched-btn" title="Marcar como visto">👁</button>
      </div>
      <div class="continue-body">
        <div class="continue-title">${item.title}</div>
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
    heroWatchlistBtn.textContent = isInWatchlist(heroItem.id, type) ? "✓ Na watchlist" : "+ Watchlist";
    heroDetailsBtn.onclick = () => openModal(heroItem.id, type);
    heroWatchlistBtn.onclick = () => {
      toggleWatchlist(heroItem);
      heroWatchlistBtn.textContent = isInWatchlist(heroItem.id, type) ? "✓ Na watchlist" : "+ Watchlist";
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
          renderRow("Em Cartaz (cinemas em Portugal)", "/movie/now_playing", { region: "PT" }),
          renderRow("Filmes populares", "/movie/popular"),
          renderRow("Mais bem avaliados", "/movie/top_rated"),
          renderRow("Em tendência esta semana", "/trending/movie/week"),
          renderRow("Em Breve nos Cinemas", "/movie/upcoming", { region: "PT" }),
        ]
      : state.type === "tv"
      ? [
          renderHero("/trending/tv/day"),
          renderRow("No Ar Agora", "/tv/on_the_air"),
          renderRow("A Estrear Hoje", "/tv/airing_today"),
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
    if (!append) grid.innerHTML = `<div class="empty-state">Ocorreu um erro ao carregar dados. Verifica a tua API key.</div>`;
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

async function loadSuggestions(query) {
  try {
    const data = await tmdbFetch(`/search/${apiType()}`, { query, page: 1 });
    let results = (data.results || []).slice(0, 5);
    if (state.type === "anime") results = (data.results || []).filter(isAnimeResult).slice(0, 5);
    if (!results.length) {
      searchSuggestions.classList.add("hidden");
      return;
    }
    searchSuggestions.innerHTML = results
      .map((r) => {
        const title = r.title || r.name;
        const year = (r.release_date || r.first_air_date || "").slice(0, 4);
        return `
          <div class="suggestion-item" data-id="${r.id}">
            <img src="${posterUrl(r.poster_path)}" alt="${title}">
            <div>
              <div class="suggestion-title">${title}</div>
              <div class="suggestion-year">${year || "-"}</div>
            </div>
          </div>
        `;
      })
      .join("");
    searchSuggestions.querySelectorAll(".suggestion-item").forEach((el) => {
      el.addEventListener("click", () => {
        searchSuggestions.classList.add("hidden");
        openModal(Number(el.dataset.id), apiType());
      });
    });
    searchSuggestions.classList.remove("hidden");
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
  loadDiscover();
});

randomPickBtn.addEventListener("click", async () => {
  if (!hasValidApiKey()) return;
  randomPickBtn.disabled = true;
  randomPickBtn.textContent = "🎲 A escolher...";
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
    randomPickBtn.textContent = "🎲 Não sabes o que ver?";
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

// ---------- Vista: A Minha Lista ----------
document.querySelectorAll("#view-watchlist .sub-tabs .tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll("#view-watchlist .sub-tabs .tab-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    state.listTab = btn.dataset.list;
    renderWatchlistView();
  });
});

document.querySelectorAll(".category-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".category-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    state.watchlistCategory = btn.dataset.category;
    renderWatchlistView();
  });
});

// Remove uma entrada de "watched" por inteiro, incluindo progresso por episódio —
// diferente de toggleWatched(), que quando incompleta a marca antes como concluída.
function removeWatchedEntry(item) {
  if (!isLoggedIn()) return;
  updateUserData((user) => {
    const idx = user.watched.findIndex((i) => i.id === item.id && i.type === item.type);
    if (idx >= 0) user.watched.splice(idx, 1);
  });
}

function renderWatchlistView() {
  if (!isLoggedIn()) {
    watchlistLoginRequired.classList.remove("hidden");
    watchlistContent.classList.add("hidden");
    return;
  }
  watchlistLoginRequired.classList.add("hidden");
  watchlistContent.classList.remove("hidden");

  const data = getCurrentUserData();
  const items =
    state.listTab === "towatch"
      ? data.watchlist
      : state.listTab === "watching"
      ? data.watched.filter((i) => !isEntryFullyWatched(i))
      : data.watched.filter(isEntryFullyWatched);
  const categorized = state.watchlistCategory === "all" ? items : items.filter((i) => itemCategory(i) === state.watchlistCategory);
  const sorted = [...categorized].sort((a, b) => (b.addedAt || b.watchedAt || 0) - (a.addedAt || a.watchedAt || 0));

  renderGrid(watchlistGrid, sorted, null, {
    removable: true,
    onRemove: (item) => {
      if (state.listTab === "towatch") toggleWatchlist(item);
      else removeWatchedEntry(item);
    },
  });
}

// ---------- Vista: Calendário de estreias ----------
// Séries "a acompanhar": tanto as que estão só na watchlist (por ver) como as que já
// começaste a ver mas ainda não terminaste ("A ver") — uma série sai da watchlist assim que
// marcas o 1º episódio, por isso só olhar para a watchlist deixava de fora quem já vai a meio.
function getTrackedTvShows() {
  const data = getCurrentUserData();
  if (!data) return [];
  const watchlistShows = data.watchlist.filter((i) => i.type === "tv");
  const watchingShows = data.watched.filter((i) => i.type === "tv" && !isEntryFullyWatched(i));
  const seen = new Set();
  return [...watchlistShows, ...watchingShows].filter((s) => {
    const key = `${s.id}-${s.type}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

// Estado do calendário: guarda-se fora da função porque a grelha (mudar de mês, escolher um
// dia) não deve obrigar a voltar a pedir tudo à TMDb — só o carregamento inicial precisa disso.
let calendarUpcomingByDate = new Map(); // "AAAA-MM-DD" -> [{ show, episode, aired }]
let calendarViewDate = new Date(); // mês atualmente visível na grelha
let calendarSelectedKey = null; // dia selecionado (para o painel à direita)

// O calendário dá para navegar até um ano para trás e um ano para a frente — além disso
// não faz sentido, séries antigas encheriam o calendário com datas sem qualquer relevância.
const CALENDAR_RANGE_DAYS = 365;

function daysBetween(fromKey, toKey) {
  const from = new Date(`${fromKey}T00:00:00`);
  const to = new Date(`${toKey}T00:00:00`);
  return Math.round((to - from) / 86400000);
}

function calendarRelativeLabel(todayKey, airDateKey) {
  const diff = daysBetween(todayKey, airDateKey);
  if (diff === 0) return "hoje";
  if (diff === 1) return "amanhã";
  if (diff === -1) return "ontem";
  if (diff > 1) return `daqui a ${diff} dias`;
  return `há ${Math.abs(diff)} dias`;
}

async function renderCalendarView() {
  const loginRequired = document.getElementById("calendar-login-required");
  const content = document.getElementById("calendar-content");
  const summary = document.getElementById("calendar-summary");

  if (!isLoggedIn()) {
    loginRequired.classList.remove("hidden");
    content.classList.add("hidden");
    return;
  }
  loginRequired.classList.add("hidden");
  content.classList.remove("hidden");
  summary.classList.add("hidden");
  document.getElementById("calendar-grid").innerHTML = `<div class="loading">A carregar...</div>`;
  document.getElementById("calendar-day-list").innerHTML = "";

  const shows = getTrackedTvShows();
  calendarUpcomingByDate = new Map();
  const todayKey = new Date().toISOString().slice(0, 10);
  calendarSelectedKey = todayKey;
  calendarViewDate = new Date();

  if (!shows.length) {
    document.getElementById("calendar-grid").innerHTML = "";
    document.getElementById("calendar-day-list").innerHTML = `<div class="empty-state">Ainda não tens séries na watchlist nem "A ver". Adiciona algumas para veres aqui as próximas estreias.</div>`;
    renderCalendarMonth();
    return;
  }

  const addEntry = (show, episode, aired) => {
    const list = calendarUpcomingByDate.get(episode.air_date) || [];
    list.push({ show, episode, aired });
    calendarUpcomingByDate.set(episode.air_date, list);
  };

  try {
    const details = await Promise.all(shows.map((s) => tmdbFetch(`/tv/${s.id}`).catch(() => null)));

    // `next_episode_to_air`/`last_episode_to_air` só dão um episódio de cada — para o calendário
    // ter conteúdo num ano inteiro para trás e para a frente, vão-se buscar a temporada anterior,
    // a atual e a seguinte (a "seguinte" pode ainda nem existir, e tudo bem: falha e ignora-se).
    const currentSeasonNumber = (detail) =>
      detail?.next_episode_to_air?.season_number ??
      detail?.last_episode_to_air?.season_number ??
      detail?.seasons?.filter((s) => s.season_number > 0).slice(-1)[0]?.season_number;

    const seasonFetchPlan = details.map((detail) => {
      const current = currentSeasonNumber(detail);
      if (!detail || !current) return [];
      const known = new Set((detail.seasons || []).filter((s) => s.season_number > 0).map((s) => s.season_number));
      return [current - 1, current, current + 1].filter((n) => n > 0 && (n === current || known.has(n) || n === current + 1));
    });

    const seasonDetails = await Promise.all(
      seasonFetchPlan.map((seasonNumbers, i) =>
        Promise.all(seasonNumbers.map((n) => tmdbFetch(`/tv/${shows[i].id}/season/${n}`).catch(() => null)))
      )
    );

    shows.forEach((show, i) => {
      const seasonEpisodes = seasonDetails[i].flatMap((season) => season?.episodes || []);
      if (seasonEpisodes.length) {
        seasonEpisodes.forEach((ep) => {
          if (!ep.air_date || Math.abs(daysBetween(todayKey, ep.air_date)) > CALENDAR_RANGE_DAYS) return;
          addEntry(show, ep, ep.air_date < todayKey);
        });
        return;
      }

      // Falha a ir buscar as temporadas (ou a série não tem temporadas numeradas): mantém-se o
      // comportamento anterior, só com o próximo/último episódio conhecidos pela TMDb.
      const next = details[i]?.next_episode_to_air;
      if (next?.air_date) addEntry(show, next, false);

      const last = details[i]?.last_episode_to_air;
      if (last?.air_date && last.air_date !== next?.air_date && daysBetween(last.air_date, todayKey) <= CALENDAR_RANGE_DAYS) {
        addEntry(show, last, true);
      }
    });

    // Resumo no topo: quantos dias faltam para a próxima estreia (entre as séries seguidas).
    const nextDates = [...calendarUpcomingByDate.entries()]
      .filter(([key, entries]) => key >= todayKey && entries.some((e) => !e.aired))
      .sort(([a], [b]) => (a < b ? -1 : 1));
    if (nextDates.length) {
      const [nextKey, nextEntries] = nextDates[0];
      const upcoming = nextEntries.filter((e) => !e.aired);
      const label = calendarRelativeLabel(todayKey, nextKey);
      const names = upcoming.map((e) => e.show.title).join(", ");
      summary.textContent =
        upcoming.length > 1
          ? `Próximas estreias ${label} (${nextKey.split("-").reverse().join("/")}): ${names}`
          : `Próxima estreia ${label} (${nextKey.split("-").reverse().join("/")}): ${names} — T${upcoming[0].episode.season_number}E${upcoming[0].episode.episode_number}`;
      summary.classList.remove("hidden");
    }

    // Por omissão, seleciona o dia com estreia mais próximo (hoje ou o primeiro depois de hoje);
    // se não houver nenhuma estreia futura, mostra na mesma o mês/dia de hoje.
    const sortedDates = [...calendarUpcomingByDate.keys()].sort();
    calendarSelectedKey = sortedDates.find((d) => d >= todayKey) || sortedDates[0] || todayKey;
    const [y, m] = calendarSelectedKey.split("-").map(Number);
    calendarViewDate = new Date(y, m - 1, 1);
  } catch (err) {
    console.error(err);
  }

  renderCalendarMonth();
}

function renderCalendarMonth() {
  const grid = document.getElementById("calendar-grid");
  const label = document.getElementById("calendar-month-label");
  const year = calendarViewDate.getFullYear();
  const month = calendarViewDate.getMonth();

  label.textContent = calendarViewDate.toLocaleDateString("pt-PT", { month: "long", year: "numeric" });

  // Navegação limitada a um ano para trás e um ano para a frente (a partir de hoje).
  const today = new Date();
  const minMonth = new Date(today.getFullYear(), today.getMonth() - 12, 1);
  const maxMonth = new Date(today.getFullYear(), today.getMonth() + 12, 1);
  document.getElementById("calendar-prev-btn").disabled = new Date(year, month - 1, 1) < minMonth;
  document.getElementById("calendar-next-btn").disabled = new Date(year, month + 1, 1) > maxMonth;

  const firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7; // semana a começar na 2ª feira
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const todayKey = new Date().toISOString().slice(0, 10);

  grid.innerHTML = "";
  for (let i = 0; i < firstWeekday; i++) {
    grid.appendChild(document.createElement("div"));
  }
  for (let day = 1; day <= daysInMonth; day++) {
    const key = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    const entries = calendarUpcomingByDate.get(key) || [];
    const hasAired = entries.some((e) => e.aired);
    const hasUpcoming = entries.some((e) => !e.aired);

    let marker = "";
    if (entries.length > 1) {
      marker = `<span class="calendar-day-badge${hasUpcoming ? "" : " is-aired"}">${entries.length}</span>`;
    } else if (entries.length === 1) {
      marker = `<span class="calendar-day-dot${hasAired && !hasUpcoming ? " is-aired" : ""}"></span>`;
    }

    const cell = document.createElement("button");
    cell.type = "button";
    cell.className = "calendar-day-cell";
    if (key === todayKey) cell.classList.add("is-today");
    if (key === calendarSelectedKey) cell.classList.add("is-selected");
    cell.innerHTML = `<span>${day}</span>${marker}`;
    cell.addEventListener("click", () => {
      calendarSelectedKey = key;
      renderCalendarMonth();
    });
    grid.appendChild(cell);
  }

  renderCalendarDayPanel();
}

function renderCalendarDayPanel() {
  const title = document.getElementById("calendar-day-title");
  const list = document.getElementById("calendar-day-list");
  if (!calendarSelectedKey) return;

  title.textContent = new Date(`${calendarSelectedKey}T00:00:00`).toLocaleDateString("pt-PT", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  const entries = calendarUpcomingByDate.get(calendarSelectedKey) || [];
  if (!entries.length) {
    list.innerHTML = `<div class="empty-state">Sem episódios a estrear neste dia.</div>`;
    return;
  }
  const todayKey = new Date().toISOString().slice(0, 10);
  list.innerHTML = entries
    .map(({ show, episode, aired }) => {
      const relative = calendarRelativeLabel(todayKey, calendarSelectedKey);
      const tagClass = aired ? "is-aired" : "is-upcoming";
      const tagLabel = aired ? `saiu ${relative}` : relative;
      return `
        <div class="calendar-item" data-id="${show.id}" data-type="tv">
          <img class="calendar-poster" src="${posterUrl(show.poster_path)}" alt="${show.title}">
          <div class="calendar-info">
            <div class="calendar-show-title">${show.title}</div>
            <div class="calendar-episode-info">T${episode.season_number}E${episode.episode_number}${episode.name ? ` — "${episode.name}"` : ""}</div>
            <div class="calendar-item-tag ${tagClass}">${tagLabel}</div>
          </div>
        </div>
      `;
    })
    .join("");
  list.querySelectorAll(".calendar-item").forEach((el) => {
    el.addEventListener("click", () => openModal(Number(el.dataset.id), el.dataset.type));
  });
}

document.getElementById("calendar-prev-btn").addEventListener("click", () => {
  calendarViewDate = new Date(calendarViewDate.getFullYear(), calendarViewDate.getMonth() - 1, 1);
  renderCalendarMonth();
});

document.getElementById("calendar-next-btn").addEventListener("click", () => {
  calendarViewDate = new Date(calendarViewDate.getFullYear(), calendarViewDate.getMonth() + 1, 1);
  renderCalendarMonth();
});

// ---------- Vista: Estatísticas ----------
const BADGES = [
  { icon: "🎬", name: "Primeira Vista", desc: "Marca 1 filme/série como visto", check: (d) => d.watched.length >= 1 },
  { icon: "🍿", name: "Maratonista", desc: "10 vistos", check: (d) => d.watched.length >= 10 },
  { icon: "🎞️", name: "Cinéfilo", desc: "50 vistos", check: (d) => d.watched.length >= 50 },
  { icon: "🏆", name: "Lenda do Cinema", desc: "100 vistos", check: (d) => d.watched.length >= 100 },
  { icon: "✍️", name: "Crítico", desc: "10 avaliações dadas", check: (d) => d.watched.filter((i) => i.rating > 0).length >= 10 },
  { icon: "📝", name: "Escritor", desc: "5 notas pessoais escritas", check: (d) => d.watched.filter((i) => i.note).length >= 5 },
  { icon: "🎭", name: "Explorador de Géneros", desc: "Filmes/séries de 5+ géneros diferentes", check: (d) => new Set(d.watched.flatMap((i) => i.genre_ids || [])).size >= 5 },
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

// ---------- Modal de detalhe ----------
function renderStarsHtml(currentRating) {
  let html = "";
  for (let i = 1; i <= 5; i++) {
    html += `<span class="star ${i <= currentRating ? "filled" : ""}" data-star="${i}">★</span>`;
  }
  return html;
}

let modalDirty = false; // true quando watchlist/vistos/episódios mudaram enquanto o modal estava aberto

async function openModal(id, type) {
  modalOverlay.classList.remove("hidden");
  modalContent.innerHTML = `<div class="loading">A carregar...</div>`;

  try {
    const data = await tmdbFetch(`/${type}/${id}`, { append_to_response: "credits,videos,similar,watch/providers" });
    const title = data.title || data.name;
    const date = data.release_date || data.first_air_date || "-";
    const runtime = data.runtime
      ? `${data.runtime} min`
      : data.episode_run_time && data.episode_run_time[0]
      ? `${data.episode_run_time[0]} min/ep`
      : "-";
    const genres = (data.genres || []).map((g) => `<span class="genre-pill">${g.name}</span>`).join("");

    const trailer = (data.videos?.results || []).find((v) => v.type === "Trailer" && v.site === "YouTube");
    const cast = (data.credits?.cast || []).slice(0, 8);
    const similar = (data.similar?.results || []).slice(0, 8);
    const ptProviders = data["watch/providers"]?.results?.PT;
    const seasons = type === "tv" ? (data.seasons || []).filter((s) => s.season_number > 0) : [];
    const nextEpisode = data.next_episode_to_air;

    const item = {
      id: data.id,
      type,
      title,
      poster_path: data.poster_path,
      release_date: date,
      vote_average: data.vote_average,
      genre_ids: (data.genres || []).map((g) => g.id),
      original_language: data.original_language || "",
      runtime_minutes: type === "movie" ? data.runtime : null,
      total_episodes: type === "tv" ? data.number_of_episodes || null : null,
      episode_runtime: type === "tv" ? (data.episode_run_time && data.episode_run_time[0]) || null : null,
    };

    const loggedIn = isLoggedIn();
    const inWatchlist = isInWatchlist(id, type);

    // Mantém o total de episódios guardado sincronizado com o da TMDb sempre que a ficha é aberta —
    // sem isto, uma série marcada como vista ficava "vista" para sempre mesmo depois de saírem
    // episódios novos, porque o número total guardado nunca era atualizado.
    if (loggedIn && type === "tv" && item.total_episodes) {
      updateUserData((user) => {
        const entry = user.watched.find((i) => i.id === item.id && i.type === item.type);
        if (!entry) return;
        if (entry.totalEpisodes !== item.total_episodes) entry.totalEpisodes = item.total_episodes;
        if (item.episode_runtime && entry.episodeRuntime !== item.episode_runtime) entry.episodeRuntime = item.episode_runtime;
      });
    }

    const watchedEntry = loggedIn ? getCurrentUserData().watched.find((i) => i.id === id && i.type === type) : null;
    const fullyWatched = isEntryFullyWatched(watchedEntry);

    const actionsHtml = loggedIn
      ? `
        <button id="modal-watchlist-btn" class="modal-action-btn ${inWatchlist ? "active" : ""}">
          ${inWatchlist ? "✓ Na watchlist" : "+ Watchlist"}
        </button>
        <button id="modal-watched-btn" class="modal-action-btn ${fullyWatched ? "active" : ""}">
          ${fullyWatched ? "✓ Visto" : "👁 Marcar como visto"}
        </button>
        <div class="rating-stars" id="modal-rating-stars">
          ${renderStarsHtml(watchedEntry ? watchedEntry.rating : 0)}
        </div>
        ${
          watchedEntry
            ? `<div class="note-field">
                 <textarea id="modal-note" placeholder="A tua nota pessoal sobre este filme/série...">${watchedEntry.note || ""}</textarea>
                 <button id="modal-note-save" class="note-save-btn" type="button">Guardar nota</button>
               </div>`
            : ""
        }
      `
      : `<span class="modal-login-hint">Inicia sessão para guardares na tua watchlist e avaliares.</span>`;

    const providersHtml = (() => {
      if (!ptProviders) return `<p class="providers-empty">Sem informação de streaming para Portugal.</p>`;
      const groups = [
        { key: "flatrate", label: "Subscrição" },
        { key: "rent", label: "Aluguer" },
        { key: "buy", label: "Compra" },
      ];
      const rows = groups
        .filter((g) => ptProviders[g.key]?.length)
        .map(
          (g) => `
          <div class="provider-group">
            <span class="provider-group-label">${g.label}</span>
            <div class="provider-logos">
              ${ptProviders[g.key]
                .map((p) => `<img class="provider-logo" src="${TMDB_IMAGE_URL}${p.logo_path}" alt="${p.provider_name}" title="${p.provider_name}">`)
                .join("")}
            </div>
          </div>`
        )
        .join("");
      return rows || `<p class="providers-empty">Sem informação de streaming para Portugal.</p>`;
    })();

    modalContent.innerHTML = `
      <img class="modal-backdrop" src="${data.backdrop_path ? TMDB_BACKDROP_URL + data.backdrop_path : posterUrl(data.poster_path)}" alt="${title}">
      <div class="modal-body">
        <h2>${title}</h2>
        ${data.tagline ? `<p class="modal-tagline">${data.tagline}</p>` : ""}
        <div class="modal-meta">
          <span>📅 ${date}</span>
          <span>⏱️ ${runtime}</span>
          <span class="rating">★ ${data.vote_average ? data.vote_average.toFixed(1) : "-"}</span>
        </div>
        <div class="modal-meta">${genres}</div>
        ${trailer ? `<a class="trailer-link" href="https://www.youtube.com/watch?v=${trailer.key}" target="_blank" rel="noopener">▶ Ver trailer</a>` : ""}
        <p class="modal-overview">${data.overview || "Sem descrição disponível."}</p>
        <div class="modal-actions">
          ${actionsHtml}
          <button id="modal-share-btn" class="modal-action-btn" type="button">📤 Partilhar</button>
        </div>

        <h3 class="modal-section-title">Onde assistir <span style="font-weight:400;color:var(--text-dimmer);font-size:0.7rem;">(JustWatch via TMDb)</span></h3>
        <div class="providers-row">${providersHtml}</div>

        ${
          nextEpisode
            ? `<div class="next-episode-banner">
                 📅 Próximo episódio: <strong>T${nextEpisode.season_number}E${nextEpisode.episode_number}</strong>
                 ${nextEpisode.name ? `"${nextEpisode.name}"` : ""} — estreia a ${new Date(nextEpisode.air_date).toLocaleDateString("pt-PT")}
               </div>`
            : ""
        }

        ${
          seasons.length
            ? `<h3 class="modal-section-title">Temporadas e Episódios</h3>
               <div id="seasons-container">
                 ${seasons
                   .map((s) => {
                     const watchedCount = getWatchedEpisodes(id, type).filter((k) => k.startsWith(`S${s.season_number}E`)).length;
                     const fullyWatched = s.episode_count > 0 && watchedCount >= s.episode_count;
                     return `
                     <div class="season-block" data-season="${s.season_number}" data-episode-count="${s.episode_count}">
                       <div class="season-header">
                         <button class="season-toggle" type="button">
                           <span>${s.season_number}.ª Temporada</span>
                           <span class="season-progress">${watchedCount}/${s.episode_count} vistos</span>
                         </button>
                         ${
                           loggedIn
                             ? `<button class="season-check-btn ${fullyWatched ? "active" : ""}" type="button" title="Marcar/desmarcar temporada inteira como vista">✓</button>`
                             : ""
                         }
                       </div>
                       <div class="season-episodes hidden"></div>
                     </div>
                   `;
                   })
                   .join("")}
               </div>`
            : ""
        }

        ${
          cast.length
            ? `<h3 class="modal-section-title">Elenco</h3>
               <div class="cast-row">
                 ${cast
                   .map(
                     (c) => `
                   <div class="cast-member" data-person-id="${c.id}">
                     <img class="cast-photo" src="${c.profile_path ? TMDB_IMAGE_URL + c.profile_path : "https://placehold.co/90x90/171C27/5A6274?text=?"}" alt="${c.name}">
                     <div class="cast-name">${c.name}</div>
                     <div class="cast-character">${c.character || ""}</div>
                   </div>`
                   )
                   .join("")}
               </div>`
            : ""
        }

        ${similar.length ? `<h3 class="modal-section-title">Recomendados</h3><div class="similar-row" id="modal-similar-row"></div>` : ""}

        <h3 class="modal-section-title">Comentários</h3>
        <form id="comment-form" class="comment-form">
          ${loggedIn ? "" : `<input type="text" id="comment-author" placeholder="O teu nome" maxlength="40" required>`}
          <div class="rating-stars" id="comment-rating-stars">${renderStarsHtml(0)}</div>
          <textarea id="comment-body" placeholder="Escreve a tua opinião sobre este filme/série..." maxlength="500" required></textarea>
          <button type="submit" class="btn-primary comment-submit-btn">Publicar comentário</button>
        </form>
        <div id="comments-list" class="comments-list">
          <p class="providers-empty">A carregar comentários...</p>
        </div>
      </div>
    `;

    document.querySelectorAll(".cast-member[data-person-id]").forEach((el) => {
      el.addEventListener("click", () => openPersonModal(Number(el.dataset.personId)));
    });

    document.getElementById("modal-share-btn").addEventListener("click", () => {
      shareItemCard(item, watchedEntry?.rating || 0);
    });

    document.querySelectorAll(".season-block").forEach((block) => {
      const seasonNum = Number(block.dataset.season);
      const total = Number(block.dataset.episodeCount);
      const episodesContainer = block.querySelector(".season-episodes");
      const toggle = block.querySelector(".season-toggle");
      const checkBtn = block.querySelector(".season-check-btn");

      function updateSeasonProgressUI() {
        const watched = getWatchedEpisodes(id, type).filter((k) => k.startsWith(`S${seasonNum}E`)).length;
        block.querySelector(".season-progress").textContent = `${watched}/${total} vistos`;
        if (checkBtn) checkBtn.classList.toggle("active", total > 0 && watched >= total);
        if (episodesContainer.dataset.loaded) {
          episodesContainer.querySelectorAll(".episode-checkbox").forEach((cb) => {
            cb.checked = isEpisodeWatched(id, type, seasonNum, Number(cb.dataset.episode));
          });
        }
      }

      if (checkBtn) {
        checkBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          const watchedNow = getWatchedEpisodes(id, type).filter((k) => k.startsWith(`S${seasonNum}E`)).length;
          const markAll = watchedNow < total;
          const episodeNumbers = Array.from({ length: total }, (_, i) => i + 1);
          modalDirty = true;
          setSeasonWatched(item, seasonNum, episodeNumbers, markAll);
          updateSeasonProgressUI();
        });
      }

      toggle.addEventListener("click", async () => {
        const wasHidden = episodesContainer.classList.contains("hidden");
        document.querySelectorAll(".season-episodes").forEach((el) => el.classList.add("hidden"));
        if (!wasHidden) return;

        episodesContainer.classList.remove("hidden");
        if (episodesContainer.dataset.loaded) return;

        episodesContainer.innerHTML = `<div class="loading">A carregar...</div>`;
        try {
          const seasonData = await tmdbFetch(`/tv/${id}/season/${seasonNum}`);
          const episodes = seasonData.episodes || [];
          episodesContainer.dataset.loaded = "true";
          episodesContainer.innerHTML = episodes
            .map(
              (ep) => `
              <label class="episode-row">
                <input type="checkbox" class="episode-checkbox" data-season="${seasonNum}" data-episode="${ep.episode_number}" ${isEpisodeWatched(id, type, seasonNum, ep.episode_number) ? "checked" : ""} ${loggedIn ? "" : "disabled"}>
                <span class="episode-number">E${ep.episode_number}</span>
                <span class="episode-name">${ep.name || ""}</span>
                <span class="episode-date">${ep.air_date ? new Date(ep.air_date).toLocaleDateString("pt-PT") : ""}</span>
                ${
                  loggedIn
                    ? `<div class="rating-stars episode-rating-stars" data-season="${seasonNum}" data-episode="${ep.episode_number}">${renderStarsHtml(
                        getEpisodeRating(id, type, seasonNum, ep.episode_number)
                      )}</div>`
                    : ""
                }
              </label>
            `
            )
            .join("");

          if (loggedIn) {
            episodesContainer.querySelectorAll(".episode-checkbox").forEach((cb) => {
              cb.addEventListener("change", () => {
                modalDirty = true;
                toggleEpisodeWatched(item, Number(cb.dataset.season), Number(cb.dataset.episode));
                updateSeasonProgressUI();
              });
            });

            episodesContainer.querySelectorAll(".episode-rating-stars").forEach((starsEl) => {
              const epSeason = Number(starsEl.dataset.season);
              const epNumber = Number(starsEl.dataset.episode);
              starsEl.querySelectorAll(".star").forEach((star) => {
                star.addEventListener("click", (e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  const value = Number(star.dataset.star);
                  modalDirty = true;
                  setEpisodeRating(item, epSeason, epNumber, value);
                  starsEl.querySelectorAll(".star").forEach((s) => s.classList.toggle("filled", Number(s.dataset.star) <= value));
                  const cb = episodesContainer.querySelector(
                    `.episode-checkbox[data-season="${epSeason}"][data-episode="${epNumber}"]`
                  );
                  if (cb) cb.checked = true;
                  updateSeasonProgressUI();
                });
              });
            });
          }
        } catch (err) {
          episodesContainer.innerHTML = `<div class="empty-state">Erro ao carregar episódios.</div>`;
          console.error(err);
        }
      });
    });

    if (similar.length) {
      renderGrid(document.getElementById("modal-similar-row"), similar, type);
    }

    let commentRating = 0;
    document.querySelectorAll("#comment-rating-stars .star").forEach((star) => {
      star.addEventListener("click", () => {
        commentRating = Number(star.dataset.star);
        document.querySelectorAll("#comment-rating-stars .star").forEach((s, i) => s.classList.toggle("filled", i < commentRating));
      });
    });

    loadComments(id, type).then((comments) => renderComments("comments-list", comments));

    document.getElementById("comment-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const author = loggedIn ? getCurrentUsername() : document.getElementById("comment-author").value.trim();
      const body = document.getElementById("comment-body").value.trim();
      if (!author || !body) return;

      const submitBtn = document.querySelector(".comment-submit-btn");
      submitBtn.disabled = true;
      submitBtn.textContent = "A publicar...";

      const result = await submitComment(id, type, author, body, commentRating);

      submitBtn.disabled = false;
      submitBtn.textContent = "Publicar comentário";

      if (result.ok) {
        document.getElementById("comment-form").reset();
        commentRating = 0;
        document.querySelectorAll("#comment-rating-stars .star").forEach((s) => s.classList.remove("filled"));
        loadComments(id, type).then((comments) => renderComments("comments-list", comments));
      } else {
        alert(hasValidSupabase() ? "Não foi possível publicar o comentário. Tenta novamente." : "Comentários indisponíveis — configura o Supabase em supabase-config.js.");
      }
    });

    if (loggedIn) {
      document.getElementById("modal-watchlist-btn").addEventListener("click", () => {
        modalDirty = true;
        toggleWatchlist(item);
        openModal(id, type);
      });

      document.getElementById("modal-watched-btn").addEventListener("click", () => {
        modalDirty = true;
        toggleWatched(item, undefined, seasons);
        openModal(id, type);
      });

      document.querySelectorAll("#modal-rating-stars .star").forEach((star) => {
        star.addEventListener("click", () => {
          modalDirty = true;
          toggleWatched(item, Number(star.dataset.star));
          openModal(id, type);
        });
      });

      const noteSaveBtn = document.getElementById("modal-note-save");
      if (noteSaveBtn) {
        noteSaveBtn.addEventListener("click", () => {
          setWatchedNote(id, type, document.getElementById("modal-note").value.trim());
          noteSaveBtn.textContent = "Guardado ✓";
          setTimeout(() => (noteSaveBtn.textContent = "Guardar nota"), 1200);
        });
      }
    }
  } catch (err) {
    modalContent.innerHTML = `<div class="empty-state">Erro ao carregar detalhes.</div>`;
    console.error(err);
  }
}

async function openPersonModal(personId) {
  modalOverlay.classList.remove("hidden");
  modalContent.innerHTML = `<div class="loading">A carregar...</div>`;

  try {
    const person = await tmdbFetch(`/person/${personId}`, { append_to_response: "combined_credits" });
    if (!person.biography) {
      try {
        const enPerson = await tmdbFetch(`/person/${personId}`, { language: "en-US" });
        person.biography = enPerson.biography;
      } catch (err) {
        console.error(err);
      }
    }
    const works = (person.combined_credits?.cast || [])
      .filter((w) => w.poster_path)
      .sort((a, b) => (b.popularity || 0) - (a.popularity || 0))
      .slice(0, 12);

    modalContent.innerHTML = `
      <div class="modal-body" style="padding-top:2.2rem;">
        <img class="person-photo" src="${person.profile_path ? TMDB_IMAGE_URL + person.profile_path : "https://placehold.co/160x240/171C27/5A6274?text=?"}" alt="${person.name}">
        <h2>${person.name}</h2>
        ${person.birthday ? `<p class="modal-tagline">Nascimento: ${person.birthday}${person.place_of_birth ? ` · ${person.place_of_birth}` : ""}</p>` : ""}
        <p class="person-bio">${person.biography || "Sem biografia disponível."}</p>
        <div class="person-clear"></div>
        ${works.length ? `<h3 class="modal-section-title">Conhecido(a) por</h3><div class="similar-row" id="person-works-row"></div>` : ""}
      </div>
    `;

    if (works.length) {
      renderGrid(
        document.getElementById("person-works-row"),
        works.map((w) => itemFromApiResult(w, w.media_type)),
        null
      );
    }
  } catch (err) {
    modalContent.innerHTML = `<div class="empty-state">Erro ao carregar detalhes.</div>`;
    console.error(err);
  }
}

function closeModal() {
  modalOverlay.classList.add("hidden");
  modalContent.innerHTML = "";
  // Marcar episódios dentro do modal (ex: sair da watchlist ao ver o 1º episódio, passar para
  // "A ver") só mexia nos dados — sem isto, a vista por trás (A Minha Lista, grelha) ficava
  // com o estado antigo até mudares de aba ou recarregares a página.
  if (modalDirty) {
    modalDirty = false;
    // Só as vistas cujo conteúdo É a watchlist/vistos precisam de recarregar já — nas
    // restantes (Descobrir, Coleções...) isso obrigaria a repetir pedidos à TMDb só para
    // atualizar ícones, com flicker à mistura, e não é preciso para o problema em causa.
    if (state.view === "watchlist" || state.view === "calendar") refreshCurrentView();
  }
}

modalClose.addEventListener("click", closeModal);
modalOverlay.addEventListener("click", (e) => {
  if (e.target === modalOverlay) closeModal();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    closeModal();
    closeAuthModal();
    closePlayer();
    closeProfileModal();
  }
});

// ---------- Arranque ----------
async function init() {
  refreshAuthUI();
  await checkApiConfigured();
  await loadGenres();

  // Volta à página onde a pessoa estava antes de recarregar; loadSharedListFromUrl() corre a
  // seguir e tem sempre prioridade se o URL trouxer um link de lista partilhada (?list=...).
  const lastView = localStorage.getItem(LAST_VIEW_KEY);
  if (lastView && lastView !== "discover" && RESTORABLE_VIEWS.includes(lastView)) {
    showView(lastView);
  } else {
    loadDiscover();
  }

  await loadSharedListFromUrl();
  checkAndNotifyUpcomingEpisodes();

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js").catch((err) => console.error(err));
  }
}

init();
