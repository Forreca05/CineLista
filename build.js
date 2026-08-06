// Corre durante o build da Vercel. Lê as Environment Variables do painel
// da Vercel e gera config.js / supabase-config.js — ficheiros que nunca
// vão para o git (estão no .gitignore) mas que o site precisa para funcionar.
const fs = require("fs");

fs.writeFileSync(
  "config.js",
  `const TMDB_API_KEY = "${process.env.TMDB_API_KEY || "COLA_AQUI_A_TUA_API_KEY"}";
const TMDB_BASE_URL = "${process.env.TMDB_BASE_URL || "https://api.themoviedb.org/3"}";
const TMDB_IMAGE_URL = "${process.env.TMDB_IMAGE_URL || "https://image.tmdb.org/t/p/w500"}";
const TMDB_BACKDROP_URL = "${process.env.TMDB_BACKDROP_URL || "https://image.tmdb.org/t/p/original"}";
`
);

fs.writeFileSync(
  "supabase-config.js",
  `const SUPABASE_URL = "${process.env.SUPABASE_URL || "COLA_AQUI_O_TEU_SUPABASE_URL"}";
const SUPABASE_ANON_KEY = "${process.env.SUPABASE_ANON_KEY || "COLA_AQUI_A_TUA_ANON_KEY"}";
`
);

console.log("config.js e supabase-config.js gerados a partir das Environment Variables.");
