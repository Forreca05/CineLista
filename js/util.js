// ---------- Utilitários de HTML ----------
// Tudo o que vem de fora (TMDb, comentários, listas partilhadas, notas) passa por aqui antes de
// entrar em innerHTML, incluindo dentro de atributos.
function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

function icon(name) {
  return `<svg class="i" aria-hidden="true"><use href="#i-${name}"></use></svg>`;
}

function starsText(rating) {
  return "★".repeat(rating) + "☆".repeat(5 - rating);
}
