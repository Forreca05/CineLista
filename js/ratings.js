// ---------- Notas de outros sites (IMDb, Rotten Tomatoes, Metacritic) ----------
// A ficha abre logo com a nota da TMDb; as outras juntam-se quando chegam. Se faltar alguma
// (filme sem críticas, limite diário atingido), simplesmente não aparece.
const ratingsCache = new Map(); // a ficha volta a desenhar-se a cada clique: não repetir o pedido

function fetchExternalRatings(imdbId) {
  if (!ratingsCache.has(imdbId)) {
    const request = fetch(`/api/ratings?imdb=${encodeURIComponent(imdbId)}`)
      .then((res) => {
        if (!res.ok) throw new Error(`Erro nas notas: ${res.status}`);
        return res.json();
      })
      .then((body) => body.ratings);
    request.catch(() => ratingsCache.delete(imdbId));
    ratingsCache.set(imdbId, request);
  }
  return ratingsCache.get(imdbId);
}

function compactVotes(votes) {
  return votes ? `${new Intl.NumberFormat("pt-PT", { notation: "compact", maximumFractionDigits: 1 }).format(votes)} votos` : "";
}

function ratingHtml(site, value, scale, url, detail = "") {
  return `
    <a class="site-rating" href="${escapeHtml(url)}" target="_blank" rel="noopener">
      <span class="site-rating-value">${value}<small>${scale}</small></span>
      <span class="site-rating-name">${site}</span>
      ${detail ? `<span class="site-rating-detail">${detail}</span>` : ""}
    </a>`;
}

async function renderRatings({ id, type, title, imdbId, tmdbRating, tmdbVotes }) {
  const box = document.getElementById("modal-ratings");
  const tmdb = tmdbRating ? ratingHtml("TMDb", tmdbRating.toFixed(1), "/10", `https://www.themoviedb.org/${type}/${id}`, compactVotes(tmdbVotes)) : "";
  box.innerHTML = tmdb;
  if (!imdbId) return;
  try {
    const r = await fetchExternalRatings(imdbId);
    if (!box.isConnected) return; // a ficha já mudou
    const query = encodeURIComponent(title);
    box.innerHTML =
      (r.imdb ? ratingHtml("IMDb", r.imdb.toFixed(1), "/10", `https://www.imdb.com/title/${encodeURIComponent(imdbId)}/`, compactVotes(r.imdbVotes)) : "") +
      (Number.isFinite(r.rottenTomatoes) ? ratingHtml("Rotten Tomatoes", r.rottenTomatoes, "%", `https://www.rottentomatoes.com/search?search=${query}`, "críticas positivas") : "") +
      (Number.isFinite(r.metacritic) ? ratingHtml("Metacritic", r.metacritic, "/100", `https://www.metacritic.com/search/${query}/`, "média da crítica") : "") +
      tmdb;
  } catch (err) {
    console.error(err);
  }
}
