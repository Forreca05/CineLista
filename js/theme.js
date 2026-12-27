// ---------- Tema claro/escuro ----------
// O tema já fica aplicado antes disto correr (script inline no <head>, para evitar o "flash"
// do tema errado); aqui só é preciso manter o botão e o localStorage sincronizados com isso.
const THEME_KEY = "cinelista_theme";
const themeToggleBtn = document.getElementById("theme-toggle-btn");

function updateThemeToggleUI(theme) {
  const isLight = theme === "light";
  themeToggleBtn.innerHTML = icon(isLight ? "sun" : "moon");
  themeToggleBtn.title = isLight ? "Mudar para tema escuro" : "Mudar para tema claro";
  // A cor da barra do browser (mobile) segue o fundo do tema ativo, em vez de ficar sempre escura.
  document.querySelector('meta[name="theme-color"]').setAttribute("content", isLight ? "#E6EEEA" : "#0F2225");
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

