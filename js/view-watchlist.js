// ---------- Vista: A Minha Lista ----------
document.querySelectorAll("#view-watchlist .sub-tabs .tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll("#view-watchlist .sub-tabs .tab-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    state.listTab = btn.dataset.list;
    renderWatchlistView();
  });
});

document.querySelectorAll(".category-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".category-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    state.watchlistCategory = btn.dataset.category;
    renderWatchlistView();
  });
});

// Remove uma entrada de "watched" por inteiro, incluindo progresso por episódio —
// diferente de toggleWatched(), que quando incompleta a marca antes como concluída.
function removeWatchedEntry(item) {
  if (!isLoggedIn()) return;
  updateUserData((user) => {
    const idx = user.watched.findIndex((i) => i.id === item.id && i.type === item.type);
    if (idx >= 0) user.watched.splice(idx, 1);
  });
}

function renderWatchlistView() {
  if (!isLoggedIn()) {
    watchlistLoginRequired.classList.remove("hidden");
    watchlistContent.classList.add("hidden");
    return;
  }
  watchlistLoginRequired.classList.add("hidden");
  watchlistContent.classList.remove("hidden");

  const data = getCurrentUserData();
  const items =
    state.listTab === "towatch"
      ? data.watchlist
      : state.listTab === "watching"
      ? data.watched.filter((i) => !isEntryFullyWatched(i))
      : data.watched.filter(isEntryFullyWatched);
  const categorized = state.watchlistCategory === "all" ? items : items.filter((i) => itemCategory(i) === state.watchlistCategory);
  const sorted = [...categorized].sort((a, b) => (b.addedAt || b.watchedAt || 0) - (a.addedAt || a.watchedAt || 0));

  renderGrid(watchlistGrid, sorted, null, {
    removable: true,
    onRemove: (item) => {
      if (state.listTab === "towatch") toggleWatchlist(item);
      else removeWatchedEntry(item);
    },
  });
}

