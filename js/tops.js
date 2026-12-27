// ---------- Top 10 ----------
// Rankings da pessoa: vêm dois de origem (filmes e séries) e pode criar outros ("Terror", "2026").
// Os três primeiros aparecem como cenas grandes e os restantes como posters. A ordem da lista é a
// posição, por isso não há números guardados que possam ficar desencontrados.
const TOP_SIZE = 10;
const topOverlayKey = (i) => `${i.type}:${i.id}`;
let currentTopId = "filmes";

function getCurrentTop() {
  const { tops } = getCurrentUserData();
  return tops.find((t) => t.id === currentTopId) || tops[0] || null;
}

function updateTop(id, mutate) {
  updateUserData((user) => {
    const found = user.tops.find((t) => t.id === id);
    if (found) mutate(found);
  });
}

function topItemHtml(item, index, count, readOnly) {
  const large = index < 3;
  const still = large ? stillUrl({ still_path: item.still_path, poster_path: item.poster_path }) : posterUrl(item.poster_path);
  const title = escapeHtml(item.title);
  const year = escapeHtml((item.release_date || "").slice(0, 4));
  return `
    <li class="top-item ${large ? "is-large" : ""}" data-key="${escapeHtml(topOverlayKey(item))}" ${readOnly ? "" : 'draggable="true"'}>
      <button class="top-open" type="button" aria-label="${index + 1}.º, ${title}">
        ${still ? `<img src="${escapeHtml(still)}" alt="" loading="lazy" draggable="false">` : ""}
        <span class="top-number">${index + 1}</span>
        ${large ? `<span class="top-title">${title} <span>${year}</span></span>` : ""}
      </button>
      ${large ? "" : `<div class="top-caption">${title}</div>`}
      ${
        readOnly
          ? ""
          : `<div class="top-tools">
               <button class="icon-btn" type="button" data-move="-1" title="Subir" aria-label="Subir ${title}" ${index === 0 ? "disabled" : ""}>${icon("up")}</button>
               <button class="icon-btn" type="button" data-move="1" title="Descer" aria-label="Descer ${title}" ${index === count - 1 ? "disabled" : ""}>${icon("down")}</button>
               <button class="icon-btn remove" type="button" data-remove title="Tirar do top" aria-label="Tirar ${title} do top">${icon("close")}</button>
             </div>`
      }
    </li>`;
}

function topListHtml(items, readOnly = false) {
  const filled = items.map((item, i) => topItemHtml(item, i, items.length, readOnly)).join("");
  if (readOnly) return filled;
  const empty = Array.from({ length: Math.max(0, TOP_SIZE - items.length) }, (_, i) => {
    const position = items.length + i;
    return `
      <li class="top-item top-slot ${position < 3 ? "is-large" : ""}">
        <button class="top-open" type="button" data-add aria-label="Escolher o ${position + 1}.º">
          <span class="top-number">${position + 1}</span>
          ${i === 0 ? `<span class="top-slot-label">${icon("plus")} Escolher</span>` : ""}
        </button>
      </li>`;
  }).join("");
  return filled + empty;
}

function renderTopsView() {
  const loggedIn = isLoggedIn();
  document.getElementById("tops-login-required").classList.toggle("hidden", loggedIn);
  document.getElementById("tops-content").classList.toggle("hidden", !loggedIn);
  if (!loggedIn) return;

  const { tops } = getCurrentUserData();
  const current = getCurrentTop();
  currentTopId = current?.id;

  const chips = document.getElementById("top-chips");
  chips.innerHTML =
    tops
      .map(
        (t) =>
          `<button class="section-chip ${t.id === currentTopId ? "active" : ""}" type="button" data-top="${escapeHtml(t.id)}" aria-pressed="${t.id === currentTopId}">${escapeHtml(t.name)} <span>${t.items.length}</span></button>`
      )
      .join("") + `<button class="section-chip section-new" type="button" id="new-top-btn">${icon("plus")} Novo top</button>`;
  chips.querySelectorAll("[data-top]").forEach((btn) =>
    btn.addEventListener("click", () => {
      currentTopId = btn.dataset.top;
      renderTopsView();
    })
  );
  document.getElementById("new-top-btn").addEventListener("click", () => {
    const name = askTopName();
    if (!name) return;
    const id = `t${Date.now().toString(36)}`;
    updateUserData((user) => user.tops.push({ id, name, items: [] }));
    currentTopId = id;
    renderTopsView();
  });

  document.getElementById("top-tools").classList.toggle("hidden", !current);
  document.getElementById("top-image-btn").classList.toggle("hidden", !current?.items.length);
  document.getElementById("top-share-btn").classList.toggle("hidden", !current?.items.length);
  const list = document.getElementById("top-list");
  list.innerHTML = current ? topListHtml(current.items) : "";
  if (current) bindTopList(list, current);
}

function moveTopItem(topId, from, to) {
  updateTop(topId, (t) => {
    const [moved] = t.items.splice(from, 1);
    t.items.splice(to, 0, moved);
  });
  renderTopsView();
}

function bindTopList(list, current) {
  list.querySelectorAll("[data-add]").forEach((btn) => btn.addEventListener("click", () => openTopPicker(current.id)));

  const items = [...list.querySelectorAll("[data-key]")];
  let dragged = null;
  items.forEach((el, index) => {
    const item = current.items[index];
    el.querySelector(".top-open").addEventListener("click", () => openModal(item.id, item.type));
    el.querySelectorAll("[data-move]").forEach((btn) =>
      btn.addEventListener("click", () => {
        const step = Number(btn.dataset.move);
        moveTopItem(current.id, index, index + step);
        // Mantém o foco no mesmo título, para dar para subir várias posições seguidas com o teclado.
        const moved = document.querySelector(`#top-list [data-key="${el.dataset.key}"]`);
        const same = moved?.querySelector(`[data-move="${step}"]`);
        (same?.disabled ? moved.querySelector("[data-move]:not(:disabled)") : same)?.focus();
      })
    );
    el.querySelector("[data-remove]").addEventListener("click", () => {
      updateTop(current.id, (t) => (t.items = t.items.filter((i) => topOverlayKey(i) !== el.dataset.key)));
      renderTopsView();
      showToast(`"${item.title}" saiu do top.`, "info", {
        label: "Anular",
        onClick: () => {
          updateTop(current.id, (t) => {
            if (t.items.length < TOP_SIZE && !t.items.some((i) => topOverlayKey(i) === el.dataset.key)) t.items.splice(index, 0, item);
          });
          if (state.view === "tops") renderTopsView();
        },
      });
    });

    el.addEventListener("dragstart", (e) => {
      dragged = index;
      e.dataTransfer.effectAllowed = "move";
      e.dataTransfer.setData("text/plain", item.title);
      el.classList.add("is-dragging");
    });
    el.addEventListener("dragend", () => {
      dragged = null;
      items.forEach((i) => i.classList.remove("is-dragging", "is-drop"));
    });
    el.addEventListener("dragover", (e) => {
      if (dragged === null) return;
      e.preventDefault();
      items.forEach((i) => i.classList.toggle("is-drop", i === el && dragged !== index));
    });
    el.addEventListener("drop", (e) => {
      e.preventDefault();
      if (dragged !== null && dragged !== index) moveTopItem(current.id, dragged, index);
    });
  });
}

// ---------- Juntar títulos ----------
async function addToTop(topId, item) {
  const target = getCurrentUserData().tops.find((t) => t.id === topId);
  if (!target || target.items.length >= TOP_SIZE || target.items.some((i) => topOverlayKey(i) === topOverlayKey(item))) return false;
  const entry = {
    id: item.id,
    type: item.type,
    title: item.title,
    poster_path: item.poster_path || null,
    release_date: item.release_date || "",
    still_path: getMemory(item.id, item.type)?.still_path || item.still_path || item.backdrop_path || null,
  };
  updateTop(topId, (t) => t.items.push(entry));
  if (!entry.still_path) {
    // Títulos que vêm do histórico não trazem a cena; vai-se buscar depois, sem fazer esperar.
    tmdbFetch(`/${item.type}/${item.id}`)
      .then((data) => {
        if (!data.backdrop_path) return;
        updateTop(topId, (t) => {
          const added = t.items.find((i) => topOverlayKey(i) === topOverlayKey(entry));
          if (added) added.still_path = data.backdrop_path;
        });
        if (state.view === "tops") renderTopsView();
      })
      .catch((err) => console.error(err));
  }
  return true;
}

function openTopPicker(topId) {
  const target = getCurrentUserData().tops.find((t) => t.id === topId);
  const inTop = new Set(target.items.map(topOverlayKey));
  const { memories, watched } = getCurrentUserData();
  const best = [...watched].filter((w) => w.rating >= 4).sort((a, b) => b.rating - a.rating);
  const seen = new Set();
  const suggestions = [...memories, ...best].filter((i) => {
    const key = topOverlayKey(i);
    if (inTop.has(key) || seen.has(key)) return false;
    if (topId === "filmes" && i.type !== "movie") return false;
    if (topId === "series" && i.type !== "tv") return false;
    return seen.add(key);
  });
  openMemoryWindow();
  renderTitlePicker({
    heading: `Quem fica em ${target.items.length + 1}.º?`,
    suggestions: suggestions.slice(0, 6),
    onPick: async (item) => {
      closeMemoryWindow();
      if (!(await addToTop(topId, item))) showToast(`"${item.title}" já está neste top.`);
      renderTopsView();
    },
  });
}

// A partir da ficha de um filme: escolher em que top entra.
function openTopChooser(item) {
  openMemoryWindow();
  const { tops } = getCurrentUserData();
  memoryBody.innerHTML = `
    <div class="memory-pick">
      <h2>Em que top entra?</h2>
      <div class="top-choices">
        ${tops
          .map((t) => {
            const position = t.items.findIndex((i) => topOverlayKey(i) === topOverlayKey(item));
            const note = position >= 0 ? `Já está em ${position + 1}.º` : t.items.length >= TOP_SIZE ? "Cheio, abre para trocar" : `Entra em ${t.items.length + 1}.º`;
            return `<button class="top-choice" type="button" data-top="${escapeHtml(t.id)}"><strong>${escapeHtml(t.name)}</strong><span>${note}</span></button>`;
          })
          .join("")}
      </div>
      ${tops.length ? "" : `<p class="providers-empty">Ainda não tens nenhum top. Cria um na página Top 10.</p>`}
    </div>`;
  memoryBody.querySelectorAll("[data-top]").forEach((btn) =>
    btn.addEventListener("click", async () => {
      const id = btn.dataset.top;
      closeMemoryWindow();
      if (await addToTop(id, item)) {
        const target = getCurrentUserData().tops.find((t) => t.id === id);
        showToast(`Entrou em ${target.items.length}.º no top ${target.name}.`, "success", { label: "Ver top", onClick: () => goToTop(id) });
        if (state.view === "tops") renderTopsView();
      } else goToTop(id);
    })
  );
}

function goToTop(id) {
  closeModal();
  currentTopId = id;
  showView("tops");
}

function askTopName(current = "", ownId = null) {
  const name = (prompt("Nome do top:", current) || "").trim().slice(0, 30);
  if (!name) return null;
  if (getCurrentUserData().tops.some((t) => t.id !== ownId && t.name.toLowerCase() === name.toLowerCase())) {
    showToast(`Já tens um top "${name}".`, "error");
    return null;
  }
  return name;
}

document.getElementById("top-rename-btn").addEventListener("click", () => {
  const current = getCurrentTop();
  const name = askTopName(current.name, current.id);
  if (!name) return;
  updateTop(current.id, (t) => (t.name = name));
  renderTopsView();
});
document.getElementById("top-delete-btn").addEventListener("click", () => {
  const current = getCurrentTop();
  if (!confirm(`Apagar o top "${current.name}"?`)) return;
  updateUserData((user) => (user.tops = user.tops.filter((t) => t.id !== current.id)));
  renderTopsView();
});
document.getElementById("top-share-btn").addEventListener("click", () => {
  const current = getCurrentTop();
  shareItems(`Top ${current.name}`, current.items.map((item, i) => ({ ...item, rank: i + 1 })));
});
document.getElementById("top-image-btn").addEventListener("click", (e) => shareTopImage(getCurrentTop(), e.currentTarget));
