// ---------- Clássicos de domínio público (Internet Archive) ----------
const CLASSIC_FILMS = [
  { id: "TheGreatTrainRobbery1903_201307", title: "O Grande Assalto ao Comboio", year: 1903, note: "Um dos primeiros filmes narrativos da história do cinema." },
  { id: "DasKabinettdesDoktorCaligariTheCabinetofDrCaligari", title: "O Gabinete do Dr. Caligari", year: 1919, note: "Marco do expressionismo alemão e do cinema de terror." },
  { id: "Nosferatu_DVD_quality", title: "Nosferatu", year: 1922, note: "O primeiro grande filme de vampiros da história." },
  { id: "The_General_Buster_Keaton", title: "O Comboio Maluco", year: 1926, note: "Comédia muda clássica de Buster Keaton." },
  { id: "Metropolis1927EnglishVersion", title: "Metrópolis", year: 1927, note: "Ficção científica pioneira de Fritz Lang." },
  { id: "his_girl_friday", title: "A Comédia da Vida", year: 1940, note: "Comédia clássica com Cary Grant." },
  { id: "dracula-1931-spanish", title: "Drácula (versão espanhola)", year: 1931, note: "Filmado em simultâneo com o Drácula original de 1931." },
  { id: "afarewelltoarms1932garycooper", title: "Adeus às Armas", year: 1932, note: "Drama de guerra com Gary Cooper." },
  { id: "Night.Of.The.Living.Dead_1080p", title: "A Noite dos Mortos-Vivos", year: 1968, note: "O clássico de zombies de George A. Romero." },
  { id: "plan-9-from-outer-space_202009", title: "Plano 9 do Espaço Sideral", year: 1959, note: "Cult clássico de ficção científica." },
];

function renderClassicsView() {
  classicsGrid.innerHTML = "";
  CLASSIC_FILMS.forEach((film) => {
    const card = document.createElement("div");
    card.className = "card";
    card.innerHTML = `
      <div class="card-poster-wrap">
        <img src="https://archive.org/services/img/${film.id}" alt="${film.title}" loading="lazy"
             onerror="this.src='https://placehold.co/500x750/171C27/5A6274?text=${encodeURIComponent(film.title)}'">
      </div>
      <div class="card-info">
        <div class="card-title">${film.title}</div>
        <div class="card-meta"><span>${film.year}</span><span class="rating">▶ Ver grátis</span></div>
      </div>
    `;
    card.addEventListener("click", () => openPlayer(film));
    classicsGrid.appendChild(card);
  });
}

function openPlayer(film) {
  playerFrame.src = `https://archive.org/embed/${film.id}`;
  playerTitle.textContent = `${film.title} (${film.year})`;
  playerMeta.textContent = film.note;
  playerOverlay.classList.remove("hidden");
}

function closePlayer() {
  playerOverlay.classList.add("hidden");
  playerFrame.src = "";
}

playerClose.addEventListener("click", closePlayer);
playerOverlay.addEventListener("click", (e) => {
  if (e.target === playerOverlay) closePlayer();
});

