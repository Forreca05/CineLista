// ---------- Comentários públicos (Supabase) ----------
async function loadComments(movieId, type) {
  const client = getSupabaseClient();
  if (!client) return null;
  const { data, error } = await client
    .from("cinelista_comments")
    .select("*")
    .eq("movie_id", movieId)
    .eq("media_type", type)
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) {
    console.error(error);
    return null;
  }
  return data;
}

async function submitComment(movieId, type, body, rating) {
  const { error } = await getSupabaseClient()
    .from("cinelista_comments")
    .insert({ movie_id: movieId, media_type: type, author: getCurrentUsername(), body, rating: rating || null });
  if (error) console.error(error);
  return !error;
}

function renderComments(movieId, type, comments) {
  const container = document.getElementById("comments-list");
  if (!container) return; // a ficha já fechou
  if (comments === null) {
    container.innerHTML = `<p class="providers-empty">Não foi possível carregar os comentários.</p>`;
    return;
  }
  if (!comments.length) {
    container.innerHTML = `<p class="providers-empty">Ainda ninguém comentou.</p>`;
    return;
  }
  const myId = readCloud()?.id;
  container.innerHTML = comments
    .map(
      (c) => `
        <div class="comment-item">
          <div class="comment-header">
            <span class="comment-author">${escapeHtml(c.author)}</span>
            ${c.rating ? `<span class="comment-rating">${starsText(c.rating)}</span>` : ""}
            <span class="comment-date">${new Date(c.created_at).toLocaleDateString("pt-PT")}</span>
            ${myId && c.user_id === myId ? `<button class="link-btn" type="button" data-delete-comment="${escapeHtml(c.id)}">Apagar</button>` : ""}
          </div>
          <p class="comment-body">${escapeHtml(c.body)}</p>
        </div>
      `
    )
    .join("");
  container.querySelectorAll("[data-delete-comment]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const { error } = await getSupabaseClient().from("cinelista_comments").delete().eq("id", btn.dataset.deleteComment);
      if (error) return showToast("Não foi possível apagar o comentário.", "error");
      renderComments(movieId, type, await loadComments(movieId, type));
    });
  });
}
