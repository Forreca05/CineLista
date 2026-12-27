// ---------- Navegação entre vistas ----------
// Guarda-se a última vista visitada para o reload voltar a ela, em vez de saltar sempre para
// o Descobrir — "shared" fica de fora de propósito (é ativada diretamente por loadSharedListFromUrl
// a partir de um link com ?list=, nunca por showView, por isso nunca aqui chega a ser gravada).
const LAST_VIEW_KEY = "cinelista_last_view";
const RESTORABLE_VIEWS = ["discover", "watchlist", "memories", "extras", "stats", "profile", "calendar"];

function showView(viewName) {
  state.view = viewName;
  localStorage.setItem(LAST_VIEW_KEY, viewName);
  document.querySelectorAll(".view").forEach((v) => v.classList.remove("active"));
  document.getElementById(`view-${viewName}`).classList.add("active");

  navLinks.forEach((link) => link.classList.toggle("active", link.dataset.view === viewName));

  // Ao sair de uma lista partilhada, recarregar já não deve voltar a ela.
  if (new URLSearchParams(location.search).has("list")) history.replaceState(null, "", location.pathname);
  window.scrollTo(0, 0);

  refreshCurrentView();
}

function refreshCurrentView() {
  if (state.view === "discover") loadDiscover();
  else if (state.view === "watchlist") renderWatchlistView();
  else if (state.view === "memories") renderMemoriesView();
  else if (state.view === "stats") renderStatsView();
  else if (state.view === "profile") renderProfileView();
  else if (state.view === "extras") renderExtrasView();
  else if (state.view === "calendar") renderCalendarView();
}

navLinks.forEach((link) => {
  link.addEventListener("click", () => showView(link.dataset.view));
});

// ---------- Vista: Extras (Coleções / Clássicos Grátis / Quiz) ----------
document.querySelectorAll("#extras-tabs .tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    state.extrasTab = btn.dataset.extra;
    renderExtrasView();
  });
});

function renderExtrasView() {
  document.querySelectorAll("#extras-tabs .tab-btn").forEach((b) => b.classList.toggle("active", b.dataset.extra === state.extrasTab));
  document.querySelectorAll(".extras-panel").forEach((p) => p.classList.toggle("hidden", p.id !== `extras-${state.extrasTab}`));

  if (state.extrasTab === "lists") renderCuratedLists();
  else if (state.extrasTab === "classics") renderClassicsView();
  else if (state.extrasTab === "quiz") initQuizIfNeeded();
}

