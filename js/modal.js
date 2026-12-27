// ---------- Modal de detalhe ----------
function renderStarsHtml(currentRating) {
  let html = "";
  for (let i = 1; i <= 5; i++) {
    html += `<span class="star ${i <= currentRating ? "filled" : ""}" data-star="${i}">★</span>`;
  }
  return html;
}

function formatDate(iso) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso || "")) return iso || "-";
  return new Date(`${iso}T00:00:00`).toLocaleDateString("pt-PT", { day: "numeric", month: "long", year: "numeric" });
}

let modalDirty = false; // true quando watchlist/vistos/episódios mudaram enquanto o modal estava aberto

async function openModal(id, type) {
  modalOverlay.classList.remove("hidden");
  modalOverlay.querySelector(".modal").scrollTop = 0;
  modalContent.innerHTML = `<div class="loading">A carregar...</div>`;

  try {
    const data = await tmdbFetch(`/${type}/${id}`, { append_to_response: "credits,videos,similar,watch/providers,external_ids" });
    const title = data.title || data.name;
    const date = data.release_date || data.first_air_date || "-";
    const runtime = data.runtime
      ? `${data.runtime} min`
      : data.episode_run_time && data.episode_run_time[0]
      ? `${data.episode_run_time[0]} min/ep`
      : "-";
    const genres = (data.genres || []).map((g) => `<span class="genre-pill">${g.name}</span>`).join("");

    const trailer = (data.videos?.results || []).find((v) => v.type === "Trailer" && v.site === "YouTube");
    const cast = (data.credits?.cast || []).slice(0, 8);
    const similar = (data.similar?.results || []).slice(0, 8);
    const ptProviders = data["watch/providers"]?.results?.PT;
    const seasons = type === "tv" ? (data.seasons || []).filter((s) => s.season_number > 0) : [];
    const nextEpisode = data.next_episode_to_air;

    const item = {
      id: data.id,
      type,
      title,
      poster_path: data.poster_path,
      release_date: date,
      vote_average: data.vote_average,
      genre_ids: (data.genres || []).map((g) => g.id),
      original_language: data.original_language || "",
      runtime_minutes: type === "movie" ? data.runtime : null,
      total_episodes: type === "tv" ? data.number_of_episodes || null : null,
      episode_runtime: type === "tv" ? (data.episode_run_time && data.episode_run_time[0]) || null : null,
    };

    trackRecentlyViewed(item);

    const loggedIn = isLoggedIn();
    const inWatchlist = isInWatchlist(id, type);

    // Mantém o total de episódios guardado sincronizado com o da TMDb sempre que a ficha é aberta —
    // sem isto, uma série marcada como vista ficava "vista" para sempre mesmo depois de saírem
    // episódios novos, porque o número total guardado nunca era atualizado.
    if (loggedIn && type === "tv" && item.total_episodes) {
      updateUserData((user) => {
        const entry = user.watched.find((i) => i.id === item.id && i.type === item.type);
        if (!entry) return;
        if (entry.totalEpisodes !== item.total_episodes) entry.totalEpisodes = item.total_episodes;
        if (item.episode_runtime && entry.episodeRuntime !== item.episode_runtime) entry.episodeRuntime = item.episode_runtime;
      });
    }

    const watchedEntry = loggedIn ? getCurrentUserData().watched.find((i) => i.id === id && i.type === type) : null;
    const fullyWatched = isEntryFullyWatched(watchedEntry);
    const memory = loggedIn ? getMemory(id, type) : null;

    const actionsHtml = loggedIn
      ? `
        <button id="modal-watchlist-btn" class="modal-action-btn ${inWatchlist ? "active" : ""}">
          ${icon(inWatchlist ? "check" : "plus")} ${inWatchlist ? "Na lista" : "Quero ver"}
        </button>
        <button id="modal-watched-btn" class="modal-action-btn ${fullyWatched ? "active" : ""}">
          ${icon("eye")} ${fullyWatched ? "Visto" : "Já vi"}
        </button>
        <button id="modal-memory-btn" class="modal-action-btn ${memory ? "active" : ""}" type="button">
          ${icon("quote")} ${memory ? "Editar memória" : "Guardar memória"}
        </button>
        <button id="modal-top-btn" class="modal-action-btn" type="button">${icon("podium")} Pôr num top</button>
        <div class="rating-stars" id="modal-rating-stars" role="group" aria-label="A tua avaliação">
          ${renderStarsHtml(watchedEntry ? watchedEntry.rating : 0)}
        </div>
        ${
          watchedEntry
            ? `<div class="note-field">
                 <textarea id="modal-note" placeholder="Nota só para ti">${escapeHtml(watchedEntry.note)}</textarea>
                 <button id="modal-note-save" class="note-save-btn" type="button">Guardar nota</button>
               </div>`
            : ""
        }
      `
      : `<button id="modal-login-btn" class="btn-primary" type="button">Entra para guardar e avaliar</button>`;

    const providersHtml = (() => {
      if (!ptProviders) return `<p class="providers-empty">Sem informação de streaming para Portugal.</p>`;
      const groups = [
        { key: "flatrate", label: "Subscrição" },
        { key: "rent", label: "Aluguer" },
        { key: "buy", label: "Compra" },
      ];
      const rows = groups
        .filter((g) => ptProviders[g.key]?.length)
        .map(
          (g) => `
          <div class="provider-group">
            <span class="provider-group-label">${g.label}</span>
            <div class="provider-logos">
              ${ptProviders[g.key]
                .map((p) => `<img class="provider-logo" src="${TMDB_IMAGE_URL}${p.logo_path}" alt="${p.provider_name}" title="${p.provider_name}">`)
                .join("")}
            </div>
          </div>`
        )
        .join("");
      return rows || `<p class="providers-empty">Sem informação de streaming para Portugal.</p>`;
    })();

    modalContent.innerHTML = `
      <div class="modal-hero">
        ${data.backdrop_path ? `<img class="modal-backdrop" src="${TMDB_STILL_URL + data.backdrop_path}" alt="">` : ""}
      </div>
      <div class="modal-body">
        <img class="modal-poster" src="${posterUrl(data.poster_path)}" alt="">
        <h2>${escapeHtml(title)}</h2>
        ${data.tagline ? `<p class="modal-tagline">${escapeHtml(data.tagline)}</p>` : ""}
        <div class="modal-meta">
          <span>${escapeHtml(formatDate(date))}</span>
          ${runtime === "-" ? "" : `<span>${runtime}</span>`}
        </div>
        <div class="modal-meta">${genres}</div>
        ${trailer ? `<a class="trailer-link" href="https://www.youtube.com/watch?v=${trailer.key}" target="_blank" rel="noopener">${icon("play")} Ver trailer</a>` : ""}
        <div id="modal-ratings" class="modal-ratings"></div>
        <p class="modal-overview">${escapeHtml(data.overview) || "Sem descrição disponível."}</p>
        <div class="modal-actions">
          ${actionsHtml}
          <button id="modal-share-btn" class="modal-action-btn" type="button">${icon("share")} Partilhar</button>
        </div>

        ${memory ? `<div class="modal-memory"><button id="modal-memory-still" class="still" type="button" aria-label="Editar memória">${stillInnerHtml(memory)}</button></div>` : ""}

        <h3 class="modal-section-title">Onde ver <span class="modal-section-source">Dados da JustWatch</span></h3>
        <div class="providers-row">${providersHtml}</div>

        ${
          nextEpisode
            ? `<div class="next-episode-banner">
                 Próximo episódio: <strong>T${nextEpisode.season_number}E${nextEpisode.episode_number}</strong>
                 ${nextEpisode.name ? escapeHtml(nextEpisode.name) : ""}, estreia a ${new Date(nextEpisode.air_date).toLocaleDateString("pt-PT")}
               </div>`
            : ""
        }

        ${
          seasons.length
            ? `<h3 class="modal-section-title">Temporadas e episódios</h3>
               <div id="seasons-container">
                 ${seasons
                   .map((s) => {
                     const watchedCount = getWatchedEpisodes(id, type).filter((k) => k.startsWith(`S${s.season_number}E`)).length;
                     const fullyWatched = s.episode_count > 0 && watchedCount >= s.episode_count;
                     return `
                     <div class="season-block" data-season="${s.season_number}" data-episode-count="${s.episode_count}">
                       <div class="season-header">
                         <button class="season-toggle" type="button">
                           <span>${s.season_number}.ª temporada</span>
                           <span class="season-progress">${watchedCount}/${s.episode_count} vistos</span>
                         </button>
                         ${
                           loggedIn
                             ? `<button class="season-check-btn ${fullyWatched ? "active" : ""}" type="button" title="Marcar ou desmarcar a temporada inteira" aria-label="Marcar ou desmarcar a temporada inteira">${icon("check")}</button>`
                             : ""
                         }
                       </div>
                       <div class="season-episodes hidden"></div>
                     </div>
                   `;
                   })
                   .join("")}
               </div>`
            : ""
        }

        ${
          cast.length
            ? `<h3 class="modal-section-title">Elenco</h3>
               <div class="cast-row">
                 ${cast
                   .map(
                     (c) => `
                   <button type="button" class="cast-member" data-person-id="${c.id}">
                     <img class="cast-photo" src="${c.profile_path ? TMDB_IMAGE_URL + c.profile_path : NO_IMAGE}" alt="">
                     <div class="cast-name">${escapeHtml(c.name)}</div>
                     <div class="cast-character">${escapeHtml(c.character)}</div>
                   </button>`
                   )
                   .join("")}
               </div>`
            : ""
        }

        ${similar.length ? `<h3 class="modal-section-title">Recomendados</h3><div class="similar-row" id="modal-similar-row"></div>` : ""}

        <h3 class="modal-section-title">Comentários</h3>
        <form id="comment-form" class="comment-form ${isCloudAccount() ? "" : "hidden"}">
          <div class="rating-stars" id="comment-rating-stars">${renderStarsHtml(0)}</div>
          <textarea id="comment-body" aria-label="Comentário" placeholder="O que achaste? Toda a gente pode ler." maxlength="500" required></textarea>
          <button type="submit" class="btn-primary comment-submit-btn">Publicar comentário</button>
        </form>
        ${isCloudAccount() || !hasValidSupabase() ? "" : `<p class="comment-login"><button id="comment-login-btn" class="link-btn" type="button">${loggedIn ? "Cria uma conta com email" : "Entra na tua conta"}</button> para comentares.</p>`}
        <div id="comments-list" class="comments-list">
          <p class="providers-empty">A carregar comentários...</p>
        </div>
      </div>
    `;

    // Pesquisar pelo título original acerta mais nos sites em inglês do que a tradução portuguesa.
    renderRatings({
      id,
      type,
      title: data.original_title || data.original_name || title,
      imdbId: data.imdb_id || data.external_ids?.imdb_id,
      tmdbRating: data.vote_average,
      tmdbVotes: data.vote_count,
    });

    document.querySelectorAll(".cast-member[data-person-id]").forEach((el) => {
      el.addEventListener("click", () => openPersonModal(Number(el.dataset.personId)));
    });

    document.getElementById("modal-share-btn").addEventListener("click", () => {
      shareItemCard(item, watchedEntry?.rating || 0);
    });

    document.querySelectorAll(".season-block").forEach((block) => {
      const seasonNum = Number(block.dataset.season);
      const total = Number(block.dataset.episodeCount);
      const episodesContainer = block.querySelector(".season-episodes");
      const toggle = block.querySelector(".season-toggle");
      const checkBtn = block.querySelector(".season-check-btn");

      function updateSeasonProgressUI() {
        const watched = getWatchedEpisodes(id, type).filter((k) => k.startsWith(`S${seasonNum}E`)).length;
        block.querySelector(".season-progress").textContent = `${watched}/${total} vistos`;
        if (checkBtn) checkBtn.classList.toggle("active", total > 0 && watched >= total);
        if (episodesContainer.dataset.loaded) {
          episodesContainer.querySelectorAll(".episode-checkbox").forEach((cb) => {
            cb.checked = isEpisodeWatched(id, type, seasonNum, Number(cb.dataset.episode));
          });
        }
      }

      if (checkBtn) {
        checkBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          const watchedNow = getWatchedEpisodes(id, type).filter((k) => k.startsWith(`S${seasonNum}E`)).length;
          const markAll = watchedNow < total;
          const episodeNumbers = Array.from({ length: total }, (_, i) => i + 1);
          modalDirty = true;
          setSeasonWatched(item, seasonNum, episodeNumbers, markAll);
          updateSeasonProgressUI();
        });
      }

      toggle.addEventListener("click", async () => {
        const wasHidden = episodesContainer.classList.contains("hidden");
        document.querySelectorAll(".season-episodes").forEach((el) => el.classList.add("hidden"));
        if (!wasHidden) return;

        episodesContainer.classList.remove("hidden");
        if (episodesContainer.dataset.loaded) return;

        episodesContainer.innerHTML = `<div class="loading">A carregar...</div>`;
        try {
          const seasonData = await tmdbFetch(`/tv/${id}/season/${seasonNum}`);
          const episodes = seasonData.episodes || [];
          episodesContainer.dataset.loaded = "true";
          episodesContainer.innerHTML = episodes
            .map(
              (ep) => `
              <label class="episode-row">
                <input type="checkbox" class="episode-checkbox" data-season="${seasonNum}" data-episode="${ep.episode_number}" ${isEpisodeWatched(id, type, seasonNum, ep.episode_number) ? "checked" : ""} ${loggedIn ? "" : "disabled"}>
                <span class="episode-number">E${ep.episode_number}</span>
                <span class="episode-name">${escapeHtml(ep.name)}</span>
                <span class="episode-date">${ep.air_date ? new Date(ep.air_date).toLocaleDateString("pt-PT") : ""}</span>
                ${
                  loggedIn
                    ? `<div class="rating-stars episode-rating-stars" data-season="${seasonNum}" data-episode="${ep.episode_number}">${renderStarsHtml(
                        getEpisodeRating(id, type, seasonNum, ep.episode_number)
                      )}</div>`
                    : ""
                }
              </label>
            `
            )
            .join("");

          if (loggedIn) {
            episodesContainer.querySelectorAll(".episode-checkbox").forEach((cb) => {
              cb.addEventListener("change", () => {
                modalDirty = true;
                toggleEpisodeWatched(item, Number(cb.dataset.season), Number(cb.dataset.episode));
                updateSeasonProgressUI();
              });
            });

            episodesContainer.querySelectorAll(".episode-rating-stars").forEach((starsEl) => {
              const epSeason = Number(starsEl.dataset.season);
              const epNumber = Number(starsEl.dataset.episode);
              starsEl.querySelectorAll(".star").forEach((star) => {
                star.addEventListener("click", (e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  const value = Number(star.dataset.star);
                  modalDirty = true;
                  setEpisodeRating(item, epSeason, epNumber, value);
                  starsEl.querySelectorAll(".star").forEach((s) => s.classList.toggle("filled", Number(s.dataset.star) <= value));
                  const cb = episodesContainer.querySelector(
                    `.episode-checkbox[data-season="${epSeason}"][data-episode="${epNumber}"]`
                  );
                  if (cb) cb.checked = true;
                  updateSeasonProgressUI();
                });
              });
            });
          }
        } catch (err) {
          episodesContainer.innerHTML = `<div class="empty-state">Erro ao carregar episódios.</div>`;
          console.error(err);
        }
      });
    });

    if (similar.length) {
      renderGrid(document.getElementById("modal-similar-row"), similar, type);
    }

    let commentRating = 0;
    document.querySelectorAll("#comment-rating-stars .star").forEach((star) => {
      star.addEventListener("click", () => {
        commentRating = Number(star.dataset.star);
        document.querySelectorAll("#comment-rating-stars .star").forEach((s, i) => s.classList.toggle("filled", i < commentRating));
      });
    });

    loadComments(id, type).then((comments) => renderComments(id, type, comments));

    document.getElementById("comment-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const body = document.getElementById("comment-body").value.trim();
      if (!body) return;

      const submitBtn = document.querySelector(".comment-submit-btn");
      submitBtn.disabled = true;
      submitBtn.textContent = "A publicar...";

      const published = await submitComment(id, type, body, commentRating);

      submitBtn.disabled = false;
      submitBtn.textContent = "Publicar comentário";

      if (published) {
        document.getElementById("comment-form").reset();
        commentRating = 0;
        document.querySelectorAll("#comment-rating-stars .star").forEach((s) => s.classList.remove("filled"));
        loadComments(id, type).then((comments) => renderComments(id, type, comments));
        showToast("Comentário publicado.", "success");
      } else {
        showToast("Não foi possível publicar o comentário. Tenta outra vez.", "error");
      }
    });

    document.getElementById("modal-login-btn")?.addEventListener("click", () => openAuthModal("login"));
    document.getElementById("comment-login-btn")?.addEventListener("click", () => openAuthModal(loggedIn ? "register" : "login"));

    if (loggedIn) {
      const memoryItem = { ...item, backdrop_path: data.backdrop_path };
      const editMemory = () => openMemoryComposer(memoryItem);
      document.getElementById("modal-memory-btn").addEventListener("click", editMemory);
      document.getElementById("modal-top-btn").addEventListener("click", () => openTopChooser(memoryItem));
      document.getElementById("modal-memory-still")?.addEventListener("click", editMemory);

      document.getElementById("modal-watchlist-btn").addEventListener("click", () => {
        modalDirty = true;
        toggleWatchlist(item);
        openModal(id, type);
      });

      document.getElementById("modal-watched-btn").addEventListener("click", () => {
        modalDirty = true;
        toggleWatched(item, undefined, seasons);
        openModal(id, type);
      });

      document.querySelectorAll("#modal-rating-stars .star").forEach((star) => {
        star.addEventListener("click", () => {
          modalDirty = true;
          const rating = Number(star.dataset.star);
          toggleWatched(item, rating);
          openModal(id, type);
          if (rating === 5 && !memory) {
            showToast("Cinco estrelas! Queres guardar porquê?", "info", { label: "Guardar memória", onClick: editMemory });
          }
        });
      });

      const noteSaveBtn = document.getElementById("modal-note-save");
      if (noteSaveBtn) {
        noteSaveBtn.addEventListener("click", () => {
          setWatchedNote(id, type, document.getElementById("modal-note").value.trim());
          noteSaveBtn.textContent = "Guardada";
          setTimeout(() => (noteSaveBtn.textContent = "Guardar nota"), 1200);
        });
      }
    }
  } catch (err) {
    modalContent.innerHTML = `<div class="empty-state">Erro ao carregar detalhes.</div>`;
    console.error(err);
  }
}

async function openPersonModal(personId) {
  modalOverlay.classList.remove("hidden");
  modalOverlay.querySelector(".modal").scrollTop = 0;
  modalContent.innerHTML = `<div class="loading">A carregar...</div>`;

  try {
    const person = await tmdbFetch(`/person/${personId}`, { append_to_response: "combined_credits" });
    if (!person.biography) {
      try {
        const enPerson = await tmdbFetch(`/person/${personId}`, { language: "en-US" });
        person.biography = enPerson.biography;
      } catch (err) {
        console.error(err);
      }
    }
    const works = (person.combined_credits?.cast || [])
      .filter((w) => w.poster_path)
      .sort((a, b) => (b.popularity || 0) - (a.popularity || 0))
      .slice(0, 12);

    modalContent.innerHTML = `
      <div class="modal-body" style="padding-top:2.2rem;">
        <img class="person-photo" src="${person.profile_path ? TMDB_IMAGE_URL + person.profile_path : NO_IMAGE}" alt="">
        <h2>${escapeHtml(person.name)}</h2>
        ${person.birthday ? `<p class="modal-tagline">Nasceu a ${formatDate(person.birthday)}${person.place_of_birth ? `, ${escapeHtml(person.place_of_birth)}` : ""}</p>` : ""}
        <p class="person-bio">${escapeHtml(person.biography) || "Sem biografia disponível."}</p>
        <div class="person-clear"></div>
        ${works.length ? `<h3 class="modal-section-title">Conhecido(a) por</h3><div class="similar-row" id="person-works-row"></div>` : ""}
      </div>
    `;

    if (works.length) {
      renderGrid(
        document.getElementById("person-works-row"),
        works.map((w) => itemFromApiResult(w, w.media_type)),
        null
      );
    }
  } catch (err) {
    modalContent.innerHTML = `<div class="empty-state">Erro ao carregar detalhes.</div>`;
    console.error(err);
  }
}

function closeModal() {
  modalOverlay.classList.add("hidden");
  modalContent.innerHTML = "";
  renderRecentlyViewed();
  // Marcar episódios dentro do modal (ex: sair da watchlist ao ver o 1º episódio, passar para
  // "A ver") só mexia nos dados — sem isto, a vista por trás (A Minha Lista, grelha) ficava
  // com o estado antigo até mudares de aba ou recarregares a página.
  if (modalDirty) {
    modalDirty = false;
    // Só as vistas cujo conteúdo É a watchlist/vistos precisam de recarregar já — nas
    // restantes (Descobrir, Coleções...) isso obrigaria a repetir pedidos à TMDb só para
    // atualizar ícones, com flicker à mistura, e não é preciso para o problema em causa.
    if (["watchlist", "calendar", "memories", "profile", "stats"].includes(state.view)) refreshCurrentView();
  }
}

modalClose.addEventListener("click", closeModal);
modalOverlay.addEventListener("click", (e) => {
  if (e.target === modalOverlay) closeModal();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    // Fecha só a janela que está por cima, para não perder a que está por baixo.
    if (!authOverlay.classList.contains("hidden")) closeAuthModal();
    else if (!memoryOverlay.classList.contains("hidden")) closeMemoryWindow();
    else if (!profileOverlay.classList.contains("hidden")) closeProfileModal();
    else if (!modalOverlay.classList.contains("hidden")) closeModal();
  }
});

