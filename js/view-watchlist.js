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

function getWatchlistTabItems() {
  const data = getCurrentUserData();
  if (state.listTab === "towatch") return data.watchlist;
  return data.watched.filter((i) => isEntryFullyWatched(i) === (state.listTab === "watched"));
}

function renderWatchlistView() {
  if (!isLoggedIn()) {
    watchlistLoginRequired.classList.remove("hidden");
    watchlistContent.classList.add("hidden");
    return;
  }
  watchlistLoginRequired.classList.add("hidden");
  watchlistContent.classList.remove("hidden");

  const items = getWatchlistTabItems();
  const categorized = state.watchlistCategory === "all" ? items : items.filter((i) => itemCategory(i) === state.watchlistCategory);
  const sorted = [...categorized].sort((a, b) => (b.addedAt || b.watchedAt || 0) - (a.addedAt || a.watchedAt || 0));

  if (!sorted.length) {
    const messages = {
      towatch: "Nada por ver. Carrega no + de um filme ou série para o juntares aqui.",
      watching: "Nenhuma série a meio. Aparecem aqui quando marcas o primeiro episódio.",
      watched: "Ainda não marcaste nada como visto. Carrega no olho de um filme para o juntares aqui.",
    };
    watchlistGrid.innerHTML = `<div class="empty-state">${messages[state.listTab]}</div>`;
    return;
  }

  renderGrid(watchlistGrid, sorted, null, {
    removable: true,
    onRemove: (item) => {
      if (state.listTab === "towatch") toggleWatchlist(item);
      else removeWatchedEntry(item);
    },
  });
}

