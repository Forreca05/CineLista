// Notas do IMDb, Rotten Tomatoes e Metacritic, através da OMDb. A key só existe no servidor.
// O plano grátis dá 1000 pedidos por dia para o site todo, por isso cada resposta com notas fica
// um dia em cache (na CDN da Vercel) e só se aceita um código do IMDb, nunca parâmetros livres.
async function fetchRatings(imdbId, apiKey) {
  if (!/^tt\d{7,10}$/.test(imdbId || "")) return { status: 400, cache: "no-store", body: { error: "Código do IMDb inválido." } };
  if (!apiKey) return { status: 200, cache: "no-store", body: { configured: false, ratings: {} } };

  try {
    const url = new URL("https://www.omdbapi.com/");
    url.searchParams.set("i", imdbId);
    url.searchParams.set("apikey", apiKey);
    const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
    const data = await res.json();
    if (!res.ok || data.Response === "False") {
      console.error("OMDb:", res.status, data.Error);
      return { status: 502, cache: "no-store", body: { error: "A OMDb não devolveu notas." } };
    }

    const from = (source) => (data.Ratings || []).find((r) => r.Source === source)?.Value;
    const number = (value) => {
      const n = parseFloat(value);
      return Number.isFinite(n) ? n : null;
    };
    return {
      status: 200,
      cache: "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
      body: {
        configured: true,
        ratings: {
          imdb: number(data.imdbRating),
          imdbVotes: number(String(data.imdbVotes || "").replace(/,/g, "")),
          rottenTomatoes: number(from("Rotten Tomatoes")),
          metacritic: number(from("Metacritic") ?? data.Metascore),
        },
      },
    };
  } catch (err) {
    console.error("OMDb:", err.message);
    return { status: 502, cache: "no-store", body: { error: "Sem resposta da OMDb." } };
  }
}

module.exports = { fetchRatings };
