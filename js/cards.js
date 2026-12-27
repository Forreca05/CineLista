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
    heroWatchlistBtn.textContent = isInWatchlist(item.id, item.type) ? "Na lista" : "Quero ver";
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
        ? `<div class="card-user-rating">${starsText(raw.rating)}</div>`
        : "";
    const noteHtml = watched && raw.note ? `<div class="card-note">${escapeHtml(raw.note)}</div>` : "";
    const progressHtml =
      item.type === "tv" && raw.episodes && raw.totalEpisodes && !isEntryFullyWatched(raw)
        ? `<div class="card-progress">${raw.episodes.length}/${raw.totalEpisodes} episódios</div>`
        : "";

    card.innerHTML = `
      <div class="card-poster-wrap">
        <button class="card-open" type="button" aria-label="${escapeHtml(title)}"><img src="${posterUrl(item.poster_path)}" alt="" loading="lazy"></button>
        <div class="card-actions">
          <button class="icon-btn watchlist-btn ${inWatchlist ? "active" : ""}" title="Quero ver" aria-label="Quero ver">${icon(inWatchlist ? "check" : "plus")}</button>
          <button class="icon-btn watched-btn ${watched ? "active" : ""}" title="Já vi" aria-label="Já vi">${icon("eye")}</button>
          <button class="icon-btn memory-btn ${getMemory(item.id, item.type) ? "active" : ""}" title="Guardar memória" aria-label="Guardar memória">${icon("quote")}</button>
          ${options.removable ? `<button class="icon-btn remove" title="Remover" aria-label="Remover">${icon("close")}</button>` : ""}
        </div>
      </div>
      <div class="card-info">
        <div class="card-title">${escapeHtml(title)}</div>
        <div class="card-meta">
          <span>${escapeHtml(date || "-")}</span>
          <span class="rating">★ ${rating}</span>
        </div>
        ${userRatingHtml}
        ${noteHtml}
        ${progressHtml}
      </div>
    `;

    card.querySelector(".card-open").addEventListener("click", () => openModal(item.id, item.type));

    card.querySelector(".watchlist-btn").addEventListener("click", (e) => {
      e.stopPropagation();
      toggleWatchlist(item);
      const btn = e.currentTarget;
      const active = isInWatchlist(item.id, item.type);
      btn.classList.toggle("active", active);
      btn.innerHTML = icon(active ? "check" : "plus");
      refreshAfterCardAction(item);
    });

    card.querySelector(".watched-btn").addEventListener("click", (e) => {
      e.stopPropagation();
      toggleWatched(item);
      const btn = e.currentTarget;
      btn.classList.toggle("active", isWatched(item.id, item.type));
      refreshAfterCardAction(item);
    });

    card.querySelector(".memory-btn").addEventListener("click", (e) => {
      e.stopPropagation();
      openMemoryComposer({ ...item, backdrop_path: raw.backdrop_path });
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

