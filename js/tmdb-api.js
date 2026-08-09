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

