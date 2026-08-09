// ---------- Listas partilháveis ----------
async function shareCurrentList() {
  if (!hasValidSupabase()) {
    showToast("Partilha de listas indisponível — configura o Supabase em supabase-config.js.", "error");
    return;
  }
  const data = getCurrentUserData();
  const items = state.listTab === "towatch" ? data.watchlist : data.watched;
  if (!items.length) {
    showToast("A tua lista está vazia — adiciona alguns títulos primeiro.", "error");
    return;
  }

  const label = state.listTab === "towatch" ? "Por ver" : "Vistos";
  const title = `${getCurrentUsername()} - ${label}`;
  const compactItems = items.map((i) => ({ id: i.id, type: i.type, title: i.title, poster_path: i.poster_path }));

  const client = getSupabaseClient();
  const { data: inserted, error } = await client
    .from("shared_lists")
    .insert({ title, author: getCurrentUsername(), items: compactItems })
    .select()
    .single();

  if (error) {
    console.error(error);
    showToast("Não foi possível criar o link de partilha. Tenta novamente.", "error");
    return;
  }

  const url = `${location.origin}${location.pathname}?list=${inserted.id}`;
  try {
    await navigator.clipboard.writeText(url);
    showToast("Link copiado para a área de transferência.", "success");
  } catch {
    prompt("Copia o link da tua lista partilhada:", url);
  }
}

async function loadSharedListFromUrl() {
  const params = new URLSearchParams(location.search);
  const listId = params.get("list");
  if (!listId || !hasValidSupabase()) return;

  const client = getSupabaseClient();
  const { data, error } = await client.from("shared_lists").select("*").eq("id", listId).single();

  if (error || !data) {
    console.error(error);
    return;
  }

  document.getElementById("shared-list-title").textContent = data.title;
  document.getElementById("shared-list-author").textContent = `Partilhada por ${data.author}`;
  renderGrid(document.getElementById("shared-list-grid"), data.items, null);

  document.querySelectorAll(".nav-link, #type-tabs, #search-form").forEach((el) => el.classList.add("hidden"));
  document.querySelectorAll(".view").forEach((v) => v.classList.remove("active"));
  document.getElementById("view-shared").classList.add("active");
}

// Fica aqui (em vez de junto ao resto dos elementos, em state.js) porque precisa que
// shareCurrentList já esteja definida — e este ficheiro só carrega depois desse.
shareListBtn.addEventListener("click", shareCurrentList);

