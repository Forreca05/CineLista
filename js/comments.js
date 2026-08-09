// ---------- Comentários / reviews partilhados (Supabase) ----------
function hasValidSupabase() {
  return (
    typeof SUPABASE_URL === "string" &&
    SUPABASE_URL &&
    SUPABASE_URL !== "COLA_AQUI_O_TEU_SUPABASE_URL" &&
    typeof SUPABASE_ANON_KEY === "string" &&
    SUPABASE_ANON_KEY &&
    SUPABASE_ANON_KEY !== "COLA_AQUI_A_TUA_ANON_KEY"
  );
}

let supabaseClient = null;
function getSupabaseClient() {
  if (!hasValidSupabase()) return null;
  if (!supabaseClient) supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  return supabaseClient;
}

async function loadComments(movieId, type) {
  const client = getSupabaseClient();
  if (!client) return null;
  const { data, error } = await client
    .from("comments")
    .select("*")
    .eq("movie_id", movieId)
    .eq("media_type", type)
    .order("created_at", { ascending: false });
  if (error) {
    console.error(error);
    return [];
  }
  return data;
}

async function submitComment(movieId, type, author, body, rating) {
  const client = getSupabaseClient();
  if (!client) return { ok: false };
  const { error } = await client
    .from("comments")
    .insert({ movie_id: movieId, media_type: type, author, body, rating: rating || null });
  if (error) {
    console.error(error);
    return { ok: false, error: error.message };
  }
  return { ok: true };
}

function renderComments(containerId, comments) {
  const container = document.getElementById(containerId);
  if (comments === null) {
    container.innerHTML = `<p class="providers-empty">Comentários indisponíveis — configura o Supabase em <code>supabase-config.js</code>.</p>`;
    return;
  }
  if (!comments.length) {
    container.innerHTML = `<p class="providers-empty">Ainda sem comentários. Sê o primeiro a partilhar a tua opinião.</p>`;
    return;
  }
  container.innerHTML = comments
    .map((c) => {
      const date = new Date(c.created_at).toLocaleDateString("pt-PT");
      const stars = c.rating ? `<span class="comment-rating">${"★".repeat(c.rating)}${"☆".repeat(5 - c.rating)}</span>` : "";
      return `
        <div class="comment-item">
          <div class="comment-header">
            <span class="comment-author">${escapeHtml(c.author)}</span>
            ${stars}
            <span class="comment-date">${date}</span>
          </div>
          <p class="comment-body">${escapeHtml(c.body)}</p>
        </div>
      `;
    })
    .join("");
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

