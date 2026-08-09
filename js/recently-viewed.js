// ---------- Fila "Vistos recentemente" (histórico de fichas abertas) ----------
// Guarda-se por browser, não por conta — funciona mesmo sem sessão iniciada, tal como o
// histórico normal de um navegador. Só regista a ficha em si (abrir para ver detalhes), não
// tem relação nenhuma com a watchlist ou com marcar como visto.
const RECENTLY_VIEWED_KEY = "cinelista_recently_viewed";
const RECENTLY_VIEWED_MAX = 20;

function trackRecentlyViewed(item) {
  const list = JSON.parse(localStorage.getItem(RECENTLY_VIEWED_KEY) || "[]");
  const withoutThis = list.filter((i) => !(i.id === item.id && i.type === item.type));
  withoutThis.unshift({
    id: item.id,
    type: item.type,
    title: item.title,
    poster_path: item.poster_path,
    release_date: item.release_date,
    vote_average: item.vote_average,
    genre_ids: item.genre_ids,
    original_language: item.original_language,
  });
  localStorage.setItem(RECENTLY_VIEWED_KEY, JSON.stringify(withoutThis.slice(0, RECENTLY_VIEWED_MAX)));
}

function renderRecentlyViewed() {
  const section = document.getElementById("recently-viewed-section");
  const row = document.getElementById("recently-viewed-row");
  if (state.view !== "discover" || isFiltering()) {
    section.classList.add("hidden");
    return;
  }

  const list = JSON.parse(localStorage.getItem(RECENTLY_VIEWED_KEY) || "[]");
  if (!list.length) {
    section.classList.add("hidden");
    return;
  }
  section.classList.remove("hidden");
  renderGrid(row, list, null);
}
