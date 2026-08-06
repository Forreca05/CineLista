// Lógica partilhada: recebe um "path" da TMDb (ex: "/movie/popular") e parâmetros,
// junta a API key (que só existe aqui, no servidor) e devolve a resposta da TMDb.
// Usado tanto pela função serverless da Vercel (api/tmdb.js) como pelo dev-server.js local.
async function proxyTmdb(path, params, apiKey) {
  if (!apiKey) {
    return { status: 500, body: { error: "TMDB_API_KEY não está configurada no servidor." } };
  }
  if (!path || !path.startsWith("/")) {
    return { status: 400, body: { error: "Parâmetro 'path' em falta ou inválido." } };
  }

  const url = new URL(`https://api.themoviedb.org/3${path}`);
  url.searchParams.set("api_key", apiKey);
  if (!params.language) url.searchParams.set("language", "pt-PT");
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && key !== "path") url.searchParams.set(key, value);
  });

  const res = await fetch(url);
  const body = await res.json();
  return { status: res.status, body };
}

module.exports = { proxyTmdb };
