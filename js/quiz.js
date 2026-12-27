// ---------- Quiz "Adivinha o Filme" ----------
const quizState = { pool: [], score: 0, total: 0, started: false };

function initQuizIfNeeded() {
  if (!quizState.started) {
    quizState.started = true;
    loadQuizQuestion();
  }
}

async function loadQuizQuestion() {
  const container = document.getElementById("quiz-container");
  container.innerHTML = `<div class="loading">A carregar...</div>`;

  try {
    if (quizState.pool.length < 4) {
      const page = Math.floor(Math.random() * 15) + 1;
      const data = await tmdbFetch("/movie/popular", { page });
      quizState.pool = (data.results || []).filter((m) => m.poster_path);
    }

    const pool = [...quizState.pool];
    const picks = [];
    while (picks.length < 4 && pool.length) {
      const idx = Math.floor(Math.random() * pool.length);
      picks.push(pool.splice(idx, 1)[0]);
    }
    quizState.pool = quizState.pool.filter((m) => !picks.includes(m));

    const correct = picks[Math.floor(Math.random() * picks.length)];
    const quizImagePath = await pickQuizImagePath(correct);
    renderQuizQuestion(correct, picks, quizImagePath);
  } catch (err) {
    container.innerHTML = `<div class="empty-state">Erro ao carregar o quiz. Recarrega a página para tentar outra vez.</div>`;
    console.error(err);
  }
}

// Os posters da TMDb costumam ter o título do filme desenhado na própria arte — mostrar isso
// tornava o quiz trivial (bastava ler a imagem, não era preciso reconhecer o filme). Preferimos
// por isso a variante "textless" do poster (arte internacional sem texto, iso_639_1 nulo) e,
// na falta dela, uma imagem de cena (backdrop, sem branding nenhum); só como último recurso —
// filme sem imagens alternativas — é que se usa mesmo o poster normal.
async function pickQuizImagePath(movie) {
  try {
    const images = await tmdbFetch(`/movie/${movie.id}/images`, { include_image_language: "null" });
    const textlessPoster = (images.posters || []).find((p) => !p.iso_639_1);
    if (textlessPoster) return textlessPoster.file_path;
  } catch (err) {
    console.error(err);
  }
  return movie.backdrop_path || movie.poster_path;
}

function renderQuizQuestion(correct, options, imagePath) {
  const container = document.getElementById("quiz-container");
  const shuffled = [...options].sort(() => Math.random() - 0.5);

  container.innerHTML = `
    <div class="quiz-score">Pontuação: ${quizState.score} / ${quizState.total}</div>
    <img class="quiz-poster" src="${posterUrl(imagePath)}" alt="Imagem do filme a adivinhar">
    <div class="quiz-options">
      ${shuffled
        .map((m) => `<button class="quiz-option-btn" data-id="${m.id}" data-correct="${m.id === correct.id}">${escapeHtml(m.title)}</button>`)
        .join("")}
    </div>
    <button id="quiz-next-btn" class="btn-primary quiz-next-btn hidden">Próxima pergunta</button>
  `;

  container.querySelectorAll(".quiz-option-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const isCorrect = btn.dataset.correct === "true";
      quizState.total += 1;
      if (isCorrect) quizState.score += 1;

      container.querySelectorAll(".quiz-option-btn").forEach((b) => {
        b.disabled = true;
        if (b.dataset.correct === "true") b.classList.add("correct");
        else if (b === btn) b.classList.add("wrong");
      });

      container.querySelector(".quiz-score").textContent = `Pontuação: ${quizState.score} / ${quizState.total}`;
      document.getElementById("quiz-next-btn").classList.remove("hidden");
    });
  });

  document.getElementById("quiz-next-btn").addEventListener("click", loadQuizQuestion);
}

