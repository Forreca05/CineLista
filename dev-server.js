// Servidor local para desenvolvimento. Serve os ficheiros estáticos do site
// e implementa as mesmas rotas /api que a Vercel usa em produção, para que
// o comportamento seja idêntico local vs. publicado. Não tem dependências externas.
const http = require("http");
const fs = require("fs");
const path = require("path");
const { proxyTmdb } = require("./api/_tmdbProxy");
const { fetchRatings } = require("./api/_omdbProxy");

// Carrega .env.local (ficheiro simples "CHAVE=valor" por linha), se existir.
const envPath = path.join(__dirname, ".env.local");
if (fs.existsSync(envPath)) {
  fs.readFileSync(envPath, "utf8")
    .split("\n")
    .forEach((line) => {
      const match = line.match(/^([A-Z0-9_]+)=(.*)$/);
      if (match) process.env[match[1]] = match[2].trim();
    });
}

const PORT = process.env.PORT || 8091;
const MIME = { ".html": "text/html", ".css": "text/css", ".js": "application/javascript", ".json": "application/json", ".svg": "image/svg+xml", ".xml": "application/xml", ".txt": "text/plain" };

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);

  if (url.pathname === "/api/tmdb") {
    const params = Object.fromEntries(url.searchParams);
    const result = await proxyTmdb(params.path, params, process.env.TMDB_API_KEY);
    res.writeHead(result.status, { "Content-Type": "application/json" });
    res.end(JSON.stringify(result.body));
    return;
  }

  if (url.pathname === "/api/ratings") {
    const result = await fetchRatings(url.searchParams.get("imdb"), process.env.OMDB_API_KEY);
    res.writeHead(result.status, { "Content-Type": "application/json", "Cache-Control": result.cache });
    res.end(JSON.stringify(result.body));
    return;
  }

  if (url.pathname === "/api/status") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ configured: !!process.env.TMDB_API_KEY }));
    return;
  }

  let filePath = path.join(__dirname, url.pathname === "/" ? "index.html" : url.pathname);
  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404);
      res.end("Not found");
      return;
    }
    res.writeHead(200, { "Content-Type": MIME[path.extname(filePath)] || "application/octet-stream" });
    res.end(data);
  });
});

server.listen(PORT, () => console.log(`CineLista (dev) em http://localhost:${PORT}`));
