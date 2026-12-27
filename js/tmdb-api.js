// ---------- TMDb (via proxy /api/tmdb — a key nunca chega ao browser) ----------
const TMDB_IMAGE_URL = "https://image.tmdb.org/t/p/w500";
const TMDB_BACKDROP_URL = "https://image.tmdb.org/t/p/original";

const NO_IMAGE =
  "data:image/svg+xml," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 300"><rect width="200" height="300" fill="#1B383C"/><path d="M60 125h80v50H60z" fill="none" stroke="#7D9694" stroke-width="5"/><circle cx="100" cy="150" r="11" fill="#7D9694"/></svg>`
  );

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
  return safeImagePath(path) ? `${TMDB_IMAGE_URL}${path}` : NO_IMAGE;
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

