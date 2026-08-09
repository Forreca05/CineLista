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

