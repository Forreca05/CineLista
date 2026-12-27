// ---------- Memórias ----------
// Os filmes que a pessoa não quer esquecer, e porquê. Cada memória é um fotograma do filme com a
// frase dela em legenda, arrumada em secções que ela própria cria ("Menace", "Chorei"...).
// Há uma memória por título, que pode estar em várias secções.
const SECTION_COLORS = 6;
const MEMORY_TEXT_MAX = 180;
const TMDB_STILL_URL = "https://image.tmdb.org/t/p/w1280";

const memoryOverlay = document.getElementById("memory-overlay");
const memoryBody = document.getElementById("memory-body");
let memorySection = "all";
let memorySearch = "";

function getMemory(id, type) {
  return getCurrentUserData()?.memories.find((m) => m.id === id && m.type === type) || null;
}

function safeImagePath(path) {
  return /^\/[\w.-]+$/.test(path || "") ? path : null;
}

function stillUrl(memory) {
  const still = safeImagePath(memory.still_path);
  if (still) return TMDB_STILL_URL + still;
  return safeImagePath(memory.poster_path) ? posterUrl(memory.poster_path) : "";
}

function sectionTagsHtml(memory, sections) {
  return sections
    .filter((s) => memory.sections.includes(s.id))
    .map((s) => `<span class="section-tag" data-color="${Number(s.color) || 0}">${escapeHtml(s.name)}</span>`)
    .join("");
}

function memoryContext(memory) {
  const parts = [];
  if (memory.with_who) parts.push(`com ${memory.with_who}`);
  if (/^\d{4}-\d{2}$/.test(memory.seen_on || "")) {
    const [y, m] = memory.seen_on.split("-").map(Number);
    parts.push(`em ${new Date(y, m - 1, 1).toLocaleDateString("pt-PT", { month: "long", year: "numeric" })}`);
  }
  return parts.length ? `Vi ${parts.join(", ")}` : "";
}

function stillInnerHtml(memory) {
  const url = stillUrl(memory);
  return `
    ${url ? `<img src="${escapeHtml(url)}" alt="" loading="lazy">` : ""}
    ${memory.text ? `<span class="subtitle"><span>${escapeHtml(memory.text)}</span></span>` : ""}
  `;
}

function memoryStillHtml(memory, { sections = [], readOnly = false } = {}) {
  const year = (memory.release_date || "").slice(0, 4);
  const context = memoryContext(memory);
  return `
    <article class="memory" data-memory="${escapeHtml(`${memory.type}:${memory.id}`)}">
      <button class="still" type="button" aria-label="Abrir ${escapeHtml(memory.title)}">${stillInnerHtml(memory)}</button>
      <div class="memory-foot">
        <div class="memory-title">${escapeHtml(memory.title)}${year ? ` <span>${escapeHtml(year)}</span>` : ""}</div>
        ${
          readOnly
            ? ""
            : `<div class="memory-tools">
                 <button class="tool-btn" type="button" data-act="image" title="Guardar como imagem" aria-label="Guardar como imagem">${icon("share")}</button>
                 <button class="tool-btn" type="button" data-act="edit" title="Editar" aria-label="Editar memória">${icon("edit")}</button>
               </div>`
        }
        ${context ? `<p class="memory-context">${escapeHtml(context)}</p>` : ""}
        <div class="memory-tags">${sectionTagsHtml(memory, sections)}</div>
      </div>
    </article>
  `;
}

// ---------- Vista ----------
function renderMemoriesView() {
  const loggedIn = isLoggedIn();
  document.getElementById("memories-login-required").classList.toggle("hidden", loggedIn);
  document.getElementById("memories-content").classList.toggle("hidden", !loggedIn);
  if (!loggedIn) return;

  const { memories, sections } = getCurrentUserData();
  if (memorySection !== "all" && !sections.some((s) => s.id === memorySection)) memorySection = "all";

  const chips = document.getElementById("memory-sections");
  const chip = (id, name, color, count) => `
    <button class="section-chip ${memorySection === id ? "active" : ""}" type="button" data-section="${escapeHtml(id)}" ${color === null ? "" : `data-color="${color}"`} aria-pressed="${memorySection === id}">
      ${escapeHtml(name)} <span>${count}</span>
    </button>`;
  chips.innerHTML =
    chip("all", "Todas", null, memories.length) +
    sections.map((s) => chip(s.id, s.name, Number(s.color) || 0, memories.filter((m) => m.sections.includes(s.id)).length)).join("") +
    `<button class="section-chip section-new" type="button" id="new-section-btn">${icon("plus")} Nova secção</button>`;
  chips.querySelectorAll("[data-section]").forEach((btn) => {
    btn.addEventListener("click", () => {
      memorySection = btn.dataset.section;
      renderMemoriesView();
    });
  });
  document.getElementById("new-section-btn").addEventListener("click", () => {
    const section = createSection();
    if (section) {
      memorySection = section.id;
      renderMemoriesView();
    }
  });

  const current = sections.find((s) => s.id === memorySection);
  document.getElementById("memory-section-tools").classList.toggle("hidden", !current);
  document.getElementById("memory-search").classList.toggle("hidden", memories.length < 6);
  document.getElementById("memory-random-btn").classList.toggle("hidden", memories.length < 2);
  renderMemoryGrid();
}

function visibleMemories() {
  const { memories } = getCurrentUserData();
  const q = memorySearch.toLowerCase();
  return memories
    .filter((m) => memorySection === "all" || m.sections.includes(memorySection))
    .filter((m) => !q || `${m.title} ${m.text} ${m.with_who || ""}`.toLowerCase().includes(q))
    .sort((a, b) => (b.addedAt || 0) - (a.addedAt || 0));
}

function renderMemoryGrid() {
  const { memories, sections } = getCurrentUserData();
  const items = visibleMemories();
  const container = document.getElementById("memory-grid");

  if (!items.length) {
    const current = sections.find((s) => s.id === memorySection);
    const message = memorySearch
      ? `Nada com "${memorySearch}".`
      : memories.length && current
        ? `Ainda não tens nada em "${current.name}".`
        : "Qual foi o último filme que não te saiu da cabeça?";
    container.innerHTML = `
      <div class="memory-empty">
        <div class="still still-empty"><span class="subtitle"><span>${escapeHtml(message)}</span></span></div>
        ${memorySearch ? "" : `<p>Escolhe um filme ou série, escreve o que queres lembrar e fica guardado aqui, em cima de uma cena.</p>
        <button class="btn-primary" type="button" id="memory-empty-add">Guardar um filme</button>`}
      </div>`;
    document.getElementById("memory-empty-add")?.addEventListener("click", () => openMemoryComposer());
    return;
  }

  container.innerHTML = items.map((m) => memoryStillHtml(m, { sections })).join("");
  container.querySelectorAll("[data-memory]").forEach((el, i) => {
    const memory = items[i];
    el.querySelector(".still").addEventListener("click", () => openModal(memory.id, memory.type));
    el.querySelector('[data-act="edit"]').addEventListener("click", () => openMemoryComposer(memory));
    el.querySelector('[data-act="image"]').addEventListener("click", (e) => shareMemoryImage(memory, e.currentTarget));
  });
}

document.getElementById("memory-add-btn").addEventListener("click", () => openMemoryComposer());
document.getElementById("memory-random-btn").addEventListener("click", () => {
  const items = getCurrentUserData().memories;
  showMemory(items[Math.floor(Math.random() * items.length)]);
});
document.getElementById("memory-search").addEventListener("input", (e) => {
  memorySearch = e.target.value.trim();
  renderMemoryGrid();
});
document.getElementById("section-rename-btn").addEventListener("click", () => {
  const section = getCurrentUserData().sections.find((s) => s.id === memorySection);
  const name = askSectionName(section.name, section.id);
  if (!name) return;
  updateUserData((user) => (user.sections.find((s) => s.id === section.id).name = name));
  renderMemoriesView();
});
document.getElementById("section-delete-btn").addEventListener("click", () => {
  const section = getCurrentUserData().sections.find((s) => s.id === memorySection);
  if (!confirm(`Apagar a secção "${section.name}"? As memórias que lá estão continuam em "Todas".`)) return;
  updateUserData((user) => {
    user.sections = user.sections.filter((s) => s.id !== section.id);
    user.memories.forEach((m) => (m.sections = m.sections.filter((id) => id !== section.id)));
  });
  renderMemoriesView();
});
document.getElementById("section-share-btn").addEventListener("click", () => {
  const section = getCurrentUserData().sections.find((s) => s.id === memorySection);
  const items = getCurrentUserData()
    .memories.filter((m) => m.sections.includes(section.id))
    .map(({ id, type, title, poster_path, still_path, release_date, text }) => ({ id, type, title, poster_path, still_path, release_date, text }));
  if (items.length && !confirm(`Quem tiver o link vê os ${items.length} títulos de "${section.name}" e as frases que escreveste. Criar o link?`)) return;
  shareItems(section.name, items);
});

function askSectionName(current = "", ownId = null) {
  const name = (prompt("Nome da secção:", current) || "").trim().slice(0, 30);
  if (!name) return null;
  if (getCurrentUserData().sections.some((s) => s.id !== ownId && s.name.toLowerCase() === name.toLowerCase())) {
    showToast(`Já tens uma secção "${name}".`, "error");
    return null;
  }
  return name;
}

function createSection() {
  const name = askSectionName();
  if (!name) return null;
  const used = getCurrentUserData().sections.map((s) => s.color);
  const free = Array.from({ length: SECTION_COLORS }, (_, i) => i).find((c) => !used.includes(c));
  const section = { id: `s${Date.now().toString(36)}`, name, color: free ?? used.length % SECTION_COLORS };
  updateUserData((user) => user.sections.push(section));
  return section;
}

// ---------- "Lembras-te?" no Descobrir ----------
let recalledKey = null;
function renderMemoryRecall() {
  const container = document.getElementById("memory-recall");
  const memories = isLoggedIn() && !isFiltering() ? getCurrentUserData().memories.filter((m) => m.text) : [];
  container.classList.toggle("hidden", !memories.length);
  if (!memories.length) return;
  // Fica a mesma até recarregar a página, para não saltar enquanto se navega.
  const memory = memories.find((m) => `${m.type}:${m.id}` === recalledKey) || memories[Math.floor(Math.random() * memories.length)];
  recalledKey = `${memory.type}:${memory.id}`;
  container.innerHTML = `
    <button class="still still-wide" type="button">${stillInnerHtml(memory)}</button>
    <p>Guardaste isto sobre <strong>${escapeHtml(memory.title)}</strong>.</p>
  `;
  container.querySelector("button").addEventListener("click", () => showMemory(memory));
}

// ---------- Janela: ver, escolher título, escrever ----------
function openMemoryWindow() {
  memoryOverlay.classList.remove("hidden");
}

function closeMemoryWindow() {
  memoryOverlay.classList.add("hidden");
  memoryBody.innerHTML = "";
}

document.getElementById("memory-close").addEventListener("click", closeMemoryWindow);
memoryOverlay.addEventListener("click", (e) => {
  // Clicar fora a meio de escrever não deve deitar o texto fora.
  if (e.target === memoryOverlay && !memoryBody.querySelector("form")) closeMemoryWindow();
});

function showMemory(memory) {
  const { sections, memories } = getCurrentUserData();
  openMemoryWindow();
  memoryBody.innerHTML = `
    <div class="memory-show">
      ${memoryStillHtml(memory, { sections })}
      ${memories.length > 1 ? `<button class="btn-outline" type="button" id="memory-another">${icon("shuffle")} Recorda-me outra</button>` : ""}
    </div>`;
  memoryBody.querySelector(".still").addEventListener("click", () => {
    closeMemoryWindow();
    openModal(memory.id, memory.type);
  });
  memoryBody.querySelector('[data-act="edit"]').addEventListener("click", () => openMemoryComposer(memory));
  memoryBody.querySelector('[data-act="image"]').addEventListener("click", (e) => shareMemoryImage(memory, e.currentTarget));
  document.getElementById("memory-another")?.addEventListener("click", () => {
    const others = getCurrentUserData().memories.filter((m) => !(m.id === memory.id && m.type === memory.type));
    if (others.length) showMemory(others[Math.floor(Math.random() * others.length)]);
  });
}

// Sem `item`, começa por perguntar qual é o filme.
function openMemoryComposer(item = null) {
  if (!isLoggedIn()) return openAuthModal("register");
  openMemoryWindow();
  if (item) renderMemoryForm(item);
  else renderMemoryPicker();
}

function renderMemoryPicker() {
  // Sugere o que já viste e ainda não tem memória, com os 5 estrelas primeiro.
  const suggestions = getCurrentUserData()
    .watched.filter((w) => !getMemory(w.id, w.type))
    .sort((a, b) => (b.rating || 0) - (a.rating || 0) || (b.watchedAt || 0) - (a.watchedAt || 0))
    .slice(0, 6);
  renderTitlePicker({ heading: "Que filme queres guardar?", suggestions, onPick: renderMemoryForm });
}

// Pesquisa de um título dentro da janela; usada pelas memórias e pelos tops.
function renderTitlePicker({ heading, suggestions, onPick }) {
  memoryBody.innerHTML = `
    <div class="memory-pick">
      <h2>${escapeHtml(heading)}</h2>
      <input type="search" id="memory-pick-input" class="field" placeholder="Nome do filme ou série" autocomplete="off" aria-label="Nome do filme ou série">
      <div id="memory-pick-results" class="pick-results"></div>
    </div>`;
  const input = document.getElementById("memory-pick-input");
  const results = document.getElementById("memory-pick-results");
  input.focus();

  const show = (items, message) => {
    results.innerHTML = items.length
      ? items
          .map(
            (i) => `
          <button class="pick-item" type="button">
            <img src="${posterUrl(i.poster_path)}" alt="">
            <span><strong>${escapeHtml(i.title)}</strong><br>${i.type === "tv" ? "Série" : "Filme"}${i.release_date ? `, ${escapeHtml(i.release_date.slice(0, 4))}` : ""}</span>
          </button>`
          )
          .join("")
      : `<p class="providers-empty">${message}</p>`;
    results.querySelectorAll(".pick-item").forEach((btn, i) => btn.addEventListener("click", () => onPick(items[i])));
  };

  show(suggestions, "Escreve pelo menos duas letras.");

  let timer;
  let request = 0;
  input.addEventListener("input", () => {
    clearTimeout(timer);
    const q = input.value.trim();
    const mine = ++request;
    if (q.length < 2) return show(suggestions, "Escreve pelo menos duas letras.");
    timer = setTimeout(async () => {
      try {
        const items = await searchTitles(q);
        if (mine === request && results.isConnected) show(items.slice(0, 8), "Nenhum título com esse nome.");
      } catch (err) {
        console.error(err);
        if (mine === request && results.isConnected) show([], "Não foi possível pesquisar. Tenta outra vez.");
      }
    }, 300);
  });
}

function renderMemoryForm(item) {
  const existing = getMemory(item.id, item.type);
  const draft = {
    still_path: item.still_path || item.backdrop_path || null,
    text: "",
    with_who: "",
    seen_on: "",
    sections: memorySection !== "all" && state.view === "memories" ? [memorySection] : [getCurrentUserData().sections[0]?.id].filter(Boolean),
    ...(existing || {}),
    id: item.id,
    type: item.type,
    title: item.title,
    poster_path: item.poster_path || null,
    release_date: item.release_date || existing?.release_date || "",
  };
  draft.sections = [...draft.sections];
  const seen = getCurrentUserData().watched.some((w) => w.id === item.id && w.type === item.type);
  const offerWatched = !existing && item.type === "movie" && !seen;

  memoryBody.innerHTML = `
    <form id="memory-form" class="memory-form">
      <div id="memory-preview" class="still"></div>
      <div id="memory-stills" class="still-picker" role="group" aria-label="Escolher a cena"></div>
      <h2>${escapeHtml(item.title)}</h2>
      <label>O que queres lembrar?
        <textarea id="memory-text" class="field" rows="2" maxlength="${MEMORY_TEXT_MAX}" placeholder="Foi menace. Aquele final...">${escapeHtml(draft.text)}</textarea>
      </label>
      <fieldset>
        <legend>Secções</legend>
        <div id="memory-form-sections" class="section-chips"></div>
      </fieldset>
      <div class="memory-form-row">
        <label>Com quem viste
          <input type="text" id="memory-with" class="field" maxlength="60" value="${escapeHtml(draft.with_who)}">
        </label>
        <label>Quando
          <input type="month" id="memory-seen-on" class="field" value="${escapeHtml(draft.seen_on)}" max="${new Date().toISOString().slice(0, 7)}">
        </label>
      </div>
      ${offerWatched ? `<label class="check"><input type="checkbox" id="memory-mark-watched" checked> Marcar também como visto</label>` : ""}
      <div class="memory-form-actions">
        <button type="submit" class="btn-primary">Guardar memória</button>
        ${existing ? `<button type="button" id="memory-delete" class="link-btn danger">Apagar memória</button>` : ""}
      </div>
    </form>`;

  const text = document.getElementById("memory-text");
  const preview = document.getElementById("memory-preview");
  const updatePreview = () => {
    preview.innerHTML = stillInnerHtml({ ...draft, text: text.value.trim() || text.placeholder });
    preview.classList.toggle("is-placeholder", !text.value.trim());
  };
  text.addEventListener("input", () => {
    // Só muda a legenda: trocar a imagem a cada tecla fazia-a piscar.
    preview.querySelector(".subtitle > span").textContent = text.value.trim() || text.placeholder;
    preview.classList.toggle("is-placeholder", !text.value.trim());
  });
  updatePreview();
  text.focus({ preventScroll: true });

  const renderChips = () => {
    const box = document.getElementById("memory-form-sections");
    box.innerHTML =
      getCurrentUserData()
        .sections.map((s) => {
          const on = draft.sections.includes(s.id);
          return `<button class="section-chip ${on ? "active" : ""}" type="button" data-section="${escapeHtml(s.id)}" data-color="${Number(s.color) || 0}" aria-pressed="${on}">${escapeHtml(s.name)}</button>`;
        })
        .join("") + `<button class="section-chip section-new" type="button" data-new>${icon("plus")} Nova secção</button>`;
    box.querySelectorAll("[data-section]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.section;
        draft.sections = draft.sections.includes(id) ? draft.sections.filter((s) => s !== id) : [...draft.sections, id];
        renderChips();
      });
    });
    box.querySelector("[data-new]").addEventListener("click", () => {
      const section = createSection();
      if (section) draft.sections.push(section.id);
      renderChips();
    });
  };
  renderChips();
  loadStillPicker(draft, updatePreview);

  document.getElementById("memory-delete")?.addEventListener("click", () => {
    if (!confirm(`Apagar a memória de "${item.title}"?`)) return;
    updateUserData((user) => (user.memories = user.memories.filter((m) => !(m.id === item.id && m.type === item.type))));
    finishMemoryEdit("Memória apagada.", item);
  });

  document.getElementById("memory-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const memory = {
      ...draft,
      text: text.value.trim(),
      with_who: document.getElementById("memory-with").value.trim(),
      seen_on: document.getElementById("memory-seen-on").value,
      addedAt: existing?.addedAt || Date.now(),
      updatedAt: Date.now(),
    };
    const markWatched = document.getElementById("memory-mark-watched")?.checked;
    updateUserData((user) => {
      const idx = user.memories.findIndex((m) => m.id === item.id && m.type === item.type);
      if (idx >= 0) user.memories[idx] = memory;
      else user.memories.push(memory);
    });
    if (markWatched && !isWatched(item.id, item.type)) {
      const { still_path, backdrop_path, ...watchedItem } = item;
      toggleWatched(watchedItem);
    }
    finishMemoryEdit("Memória guardada.", item);
  });
}

function finishMemoryEdit(message, item) {
  closeMemoryWindow();
  showToast(message, "success");
  if (!modalOverlay.classList.contains("hidden")) {
    modalDirty = true;
    openModal(item.id, item.type);
  }
  if (state.view === "discover") renderMemoryRecall();
  else if (["memories", "profile", "watchlist", "stats"].includes(state.view)) refreshCurrentView();
}

// Vai buscar cenas do filme (sem texto por cima) para a pessoa escolher a que lhe diz mais.
async function loadStillPicker(draft, onPick) {
  const box = document.getElementById("memory-stills");
  try {
    const images = await tmdbFetch(`/${draft.type}/${draft.id}/images`, { include_image_language: "null" });
    if (!box.isConnected) return;
    const paths = (images.backdrops || []).map((b) => safeImagePath(b.file_path)).filter(Boolean).slice(0, 12);
    if (draft.still_path && !paths.includes(draft.still_path)) paths.unshift(draft.still_path);
    if (!paths.length) return;
    if (!draft.still_path) {
      draft.still_path = paths[0];
      onPick();
    }
    const render = () => {
      box.innerHTML = paths
        .map(
          (p, i) =>
            `<button type="button" class="${p === draft.still_path ? "active" : ""}" aria-label="Cena ${i + 1}" aria-pressed="${p === draft.still_path}"><img src="https://image.tmdb.org/t/p/w300${p}" alt=""></button>`
        )
        .join("");
      box.querySelectorAll("button").forEach((btn, i) =>
        btn.addEventListener("click", () => {
          draft.still_path = paths[i];
          onPick();
          box.querySelectorAll("button").forEach((b, j) => {
            b.classList.toggle("active", j === i);
            b.setAttribute("aria-pressed", j === i);
          });
        })
      );
    };
    render();
  } catch (err) {
    console.error(err); // sem cenas para escolher, fica a imagem que já havia
  }
}
