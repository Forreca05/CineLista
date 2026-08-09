// ---------- Renderização de cartões ----------
// Só a vista "A Minha Lista" precisa de se voltar a desenhar por completo ao clicar num botão
// de um cartão — é a própria lista a mudar de conteúdo (o item sai do "Por ver", por exemplo).
// Nas restantes vistas (Descobrir, Coleções, ficha...) o cartão continua visível na mesma, por
// isso basta atualizar o ícone do próprio botão em vez de voltar a pedir tudo à TMDb — evitava-se
// um "reload" visível (skeletons a piscar) só para trocar um "+" por um "✓".
function refreshAfterCardAction(item) {
  if (state.view === "watchlist") {
    refreshCurrentView();
    return;
  }
  if (state.view === "discover") renderContinueWatching();
  if (String(hero.dataset.id) === String(item.id)) {
    heroWatchlistBtn.textContent = isInWatchlist(item.id, item.type) ? "✓ Na watchlist" : "+ Watchlist";
  }
}

function renderGrid(container, items, type, options = {}) {
  container.innerHTML = "";
  if (!items.length) {
    container.innerHTML = `<div class="empty-state">Sem resultados.</div>`;
    return;
  }
  items.forEach((raw) => {
    const item = raw.type ? raw : itemFromApiResult(raw, type);
    const title = item.title;
    const date = (item.release_date || "").slice(0, 4);
    const rating = item.vote_average ? item.vote_average.toFixed(1) : "-";
    const inWatchlist = isInWatchlist(item.id, item.type);
    const watched = isWatched(item.id, item.type);

    const card = document.createElement("div");
    card.className = "card";

    const userRatingHtml =
      watched && raw.rating
        ? `<div class="card-user-rating">${"★".repeat(raw.rating)}${"☆".repeat(5 - raw.rating)}</div>`
        : "";
    const noteHtml = watched && raw.note ? `<div class="card-note">"${raw.note}"</div>` : "";
    const progressHtml =
      item.type === "tv" && raw.episodes && raw.totalEpisodes && !isEntryFullyWatched(raw)
        ? `<div class="card-progress">A ver — ${raw.episodes.length}/${raw.totalEpisodes} episódios</div>`
        : "";

    card.innerHTML = `
      <div class="card-poster-wrap">
        <img src="${posterUrl(item.poster_path)}" alt="${title}" loading="lazy">
        <div class="card-actions">
          <button class="icon-btn watchlist-btn ${inWatchlist ? "active" : ""}" title="Watchlist">${inWatchlist ? "✓" : "+"}</button>
          <button class="icon-btn watched-btn ${watched ? "active" : ""}" title="Visto">👁</button>
          ${options.removable ? `<button class="icon-btn remove" title="Remover">✕</button>` : ""}
        </div>
      </div>
      <div class="card-info">
        <div class="card-title">${title}</div>
        <div class="card-meta">
          <span>${date || "-"}</span>
          <span class="rating">★ ${rating}</span>
        </div>
        ${userRatingHtml}
        ${noteHtml}
        ${progressHtml}
      </div>
    `;

    card.querySelector(".card-poster-wrap img").addEventListener("click", () => openModal(item.id, item.type));

    card.querySelector(".watchlist-btn").addEventListener("click", (e) => {
      e.stopPropagation();
      toggleWatchlist(item);
      const btn = e.currentTarget;
      const active = isInWatchlist(item.id, item.type);
      btn.classList.toggle("active", active);
      btn.textContent = active ? "✓" : "+";
      refreshAfterCardAction(item);
    });

    card.querySelector(".watched-btn").addEventListener("click", (e) => {
      e.stopPropagation();
      toggleWatched(item);
      const btn = e.currentTarget;
      btn.classList.toggle("active", isWatched(item.id, item.type));
      refreshAfterCardAction(item);
    });

    if (options.removable) {
      card.querySelector(".remove").addEventListener("click", (e) => {
        e.stopPropagation();
        options.onRemove(item);
        refreshCurrentView();
      });
    }

    container.appendChild(card);
  });
}

