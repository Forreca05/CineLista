// ---------- Listas partilháveis ----------
// Um link abre uma cópia da lista tal como estava quando foi partilhada (não acompanha mudanças).
async function shareItems(title, items) {
  if (!hasValidSupabase()) return showToast("A partilha precisa do Supabase configurado em js/config.js.", "error");
  if (!isCloudAccount()) {
    showToast("Para partilhar listas precisas de uma conta com email.");
    return openAuthModal("register");
  }
  if (!items.length) return showToast("Esta lista está vazia. Junta primeiro alguns títulos.", "error");

  const id = crypto.randomUUID();
  const { error } = await getSupabaseClient()
    .from("cinelista_lists")
    .insert({ id, title: title.slice(0, 100), author: getCurrentUsername(), items });
  if (error) {
    console.error(error);
    return showToast("Não foi possível criar o link. Tenta outra vez.", "error");
  }

  const url = `${location.origin}${location.pathname}?list=${id}`;
  try {
    await navigator.clipboard.writeText(url);
    showToast("Link copiado.", "success");
  } catch {
    prompt("Copia o link:", url);
  }
}

function shareCurrentList() {
  const labels = { towatch: "Por ver", watching: "A ver", watched: "Vistos" };
  const items = getWatchlistTabItems().map((i) => ({
    id: i.id,
    type: i.type,
    title: i.title,
    poster_path: i.poster_path,
    release_date: i.release_date,
    vote_average: i.vote_average,
  }));
  shareItems(labels[state.listTab], items);
}

async function loadSharedListFromUrl() {
  const listId = new URLSearchParams(location.search).get("list");
  if (!listId || !hasValidSupabase()) return;

  const { data, error } = await getSupabaseClient().rpc("cinelista_get_list", { list_id: listId });
  const list = data?.[0];
  if (error || !list) {
    console.error(error);
    showToast("Este link já não existe.", "error");
    return;
  }

  // O conteúdo foi escrito por outra pessoa: só se aproveita o que tem o formato esperado.
  const items = list.items
    .filter((i) => Number.isInteger(i?.id) && ["movie", "tv"].includes(i.type) && i.title)
    .map((i) => ({ ...i, vote_average: Number(i.vote_average) || 0, release_date: String(i.release_date || "") }));

  state.view = "shared";
  document.querySelectorAll(".view").forEach((v) => v.classList.remove("active"));
  navLinks.forEach((link) => link.classList.remove("active"));
  document.getElementById("view-shared").classList.add("active");
  document.getElementById("shared-list-title").textContent = list.title;
  document.getElementById("shared-list-author").textContent = `Partilhada por ${list.author}`;

  const container = document.getElementById("shared-list-grid");
  const memories = items.some((i) => typeof i.text === "string");
  const ranked = items.length > 0 && items.every((i) => Number.isInteger(i.rank));
  container.className = ranked ? "top-list" : memories ? "memory-grid" : "grid";
  if (ranked) {
    items.sort((a, b) => a.rank - b.rank);
    container.innerHTML = topListHtml(items, true);
    container.querySelectorAll(".top-open").forEach((el, i) => el.addEventListener("click", () => openModal(items[i].id, items[i].type)));
  } else if (memories) {
    container.innerHTML = items.map((i) => memoryStillHtml({ ...i, sections: [] }, { readOnly: true })).join("");
    container.querySelectorAll("[data-memory]").forEach((el, i) => {
      el.querySelector(".still").addEventListener("click", () => openModal(items[i].id, items[i].type));
    });
  } else {
    renderGrid(container, items, null);
  }
}

shareListBtn.addEventListener("click", shareCurrentList);
