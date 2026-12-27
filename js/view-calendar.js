// ---------- Vista: Calendário de estreias ----------
// Séries "a acompanhar": tanto as que estão só na watchlist (por ver) como as que já
// começaste a ver mas ainda não terminaste ("A ver") — uma série sai da watchlist assim que
// marcas o 1º episódio, por isso só olhar para a watchlist deixava de fora quem já vai a meio.
function getTrackedTvShows() {
  const data = getCurrentUserData();
  if (!data) return [];
  const watchlistShows = data.watchlist.filter((i) => i.type === "tv");
  const watchingShows = data.watched.filter((i) => i.type === "tv" && !isEntryFullyWatched(i));
  const seen = new Set();
  return [...watchlistShows, ...watchingShows].filter((s) => {
    const key = `${s.id}-${s.type}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

// Estado do calendário: guarda-se fora da função porque a grelha (mudar de mês, escolher um
// dia) não deve obrigar a voltar a pedir tudo à TMDb — só o carregamento inicial precisa disso.
let calendarUpcomingByDate = new Map(); // "AAAA-MM-DD" -> [{ show, episode, aired }]
let calendarViewDate = new Date(); // mês atualmente visível na grelha
let calendarSelectedKey = null; // dia selecionado (para o painel à direita)

// O calendário dá para navegar até um ano para trás e um ano para a frente — além disso
// não faz sentido, séries antigas encheriam o calendário com datas sem qualquer relevância.
const CALENDAR_RANGE_DAYS = 365;

function daysBetween(fromKey, toKey) {
  const from = new Date(`${fromKey}T00:00:00`);
  const to = new Date(`${toKey}T00:00:00`);
  return Math.round((to - from) / 86400000);
}

function calendarRelativeLabel(todayKey, airDateKey) {
  const diff = daysBetween(todayKey, airDateKey);
  if (diff === 0) return "hoje";
  if (diff === 1) return "amanhã";
  if (diff === -1) return "ontem";
  if (diff > 1) return `daqui a ${diff} dias`;
  return `há ${Math.abs(diff)} dias`;
}

async function renderCalendarView() {
  const loginRequired = document.getElementById("calendar-login-required");
  const content = document.getElementById("calendar-content");
  const summary = document.getElementById("calendar-summary");

  if (!isLoggedIn()) {
    loginRequired.classList.remove("hidden");
    content.classList.add("hidden");
    return;
  }
  loginRequired.classList.add("hidden");
  content.classList.remove("hidden");
  summary.classList.add("hidden");
  document.getElementById("calendar-grid").innerHTML = `<div class="loading">A carregar...</div>`;
  document.getElementById("calendar-day-list").innerHTML = "";

  const shows = getTrackedTvShows();
  calendarUpcomingByDate = new Map();
  const todayKey = new Date().toISOString().slice(0, 10);
  calendarSelectedKey = todayKey;
  calendarViewDate = new Date();

  if (!shows.length) {
    document.getElementById("calendar-grid").innerHTML = "";
    document.getElementById("calendar-day-list").innerHTML = `<div class="empty-state">Ainda não tens séries na watchlist nem "A ver". Adiciona algumas para veres aqui as próximas estreias.</div>`;
    renderCalendarMonth();
    return;
  }

  const addEntry = (show, episode, aired) => {
    const list = calendarUpcomingByDate.get(episode.air_date) || [];
    list.push({ show, episode, aired });
    calendarUpcomingByDate.set(episode.air_date, list);
  };

  try {
    const details = await Promise.all(shows.map((s) => tmdbFetch(`/tv/${s.id}`).catch(() => null)));

    // `next_episode_to_air`/`last_episode_to_air` só dão um episódio de cada — para o calendário
    // ter conteúdo num ano inteiro para trás e para a frente, vão-se buscar a temporada anterior,
    // a atual e a seguinte (a "seguinte" pode ainda nem existir, e tudo bem: falha e ignora-se).
    const currentSeasonNumber = (detail) =>
      detail?.next_episode_to_air?.season_number ??
      detail?.last_episode_to_air?.season_number ??
      detail?.seasons?.filter((s) => s.season_number > 0).slice(-1)[0]?.season_number;

    const seasonFetchPlan = details.map((detail) => {
      const current = currentSeasonNumber(detail);
      if (!detail || !current) return [];
      const known = new Set((detail.seasons || []).filter((s) => s.season_number > 0).map((s) => s.season_number));
      return [current - 1, current, current + 1].filter((n) => n > 0 && (n === current || known.has(n) || n === current + 1));
    });

    const seasonDetails = await Promise.all(
      seasonFetchPlan.map((seasonNumbers, i) =>
        Promise.all(seasonNumbers.map((n) => tmdbFetch(`/tv/${shows[i].id}/season/${n}`).catch(() => null)))
      )
    );

    shows.forEach((show, i) => {
      const seasonEpisodes = seasonDetails[i].flatMap((season) => season?.episodes || []);
      if (seasonEpisodes.length) {
        seasonEpisodes.forEach((ep) => {
          if (!ep.air_date || Math.abs(daysBetween(todayKey, ep.air_date)) > CALENDAR_RANGE_DAYS) return;
          addEntry(show, ep, ep.air_date < todayKey);
        });
        return;
      }

      // Falha a ir buscar as temporadas (ou a série não tem temporadas numeradas): mantém-se o
      // comportamento anterior, só com o próximo/último episódio conhecidos pela TMDb.
      const next = details[i]?.next_episode_to_air;
      if (next?.air_date) addEntry(show, next, false);

      const last = details[i]?.last_episode_to_air;
      if (last?.air_date && last.air_date !== next?.air_date && daysBetween(last.air_date, todayKey) <= CALENDAR_RANGE_DAYS) {
        addEntry(show, last, true);
      }
    });

    // Resumo no topo: quantos dias faltam para a próxima estreia (entre as séries seguidas).
    const nextDates = [...calendarUpcomingByDate.entries()]
      .filter(([key, entries]) => key >= todayKey && entries.some((e) => !e.aired))
      .sort(([a], [b]) => (a < b ? -1 : 1));
    if (nextDates.length) {
      const [nextKey, nextEntries] = nextDates[0];
      const upcoming = nextEntries.filter((e) => !e.aired);
      const label = calendarRelativeLabel(todayKey, nextKey);
      const names = upcoming.map((e) => e.show.title).join(", ");
      summary.textContent =
        upcoming.length > 1
          ? `Próximas estreias ${label} (${nextKey.split("-").reverse().join("/")}): ${names}`
          : `Próxima estreia ${label} (${nextKey.split("-").reverse().join("/")}): ${names} — T${upcoming[0].episode.season_number}E${upcoming[0].episode.episode_number}`;
      summary.classList.remove("hidden");
    }

    // Por omissão, seleciona o dia com estreia mais próximo (hoje ou o primeiro depois de hoje);
    // se não houver nenhuma estreia futura, mostra na mesma o mês/dia de hoje.
    const sortedDates = [...calendarUpcomingByDate.keys()].sort();
    calendarSelectedKey = sortedDates.find((d) => d >= todayKey) || sortedDates[0] || todayKey;
    const [y, m] = calendarSelectedKey.split("-").map(Number);
    calendarViewDate = new Date(y, m - 1, 1);
  } catch (err) {
    console.error(err);
  }

  renderCalendarMonth();
}

function renderCalendarMonth() {
  const grid = document.getElementById("calendar-grid");
  const label = document.getElementById("calendar-month-label");
  const year = calendarViewDate.getFullYear();
  const month = calendarViewDate.getMonth();

  label.textContent = calendarViewDate.toLocaleDateString("pt-PT", { month: "long", year: "numeric" });

  // Navegação limitada a um ano para trás e um ano para a frente (a partir de hoje).
  const today = new Date();
  const minMonth = new Date(today.getFullYear(), today.getMonth() - 12, 1);
  const maxMonth = new Date(today.getFullYear(), today.getMonth() + 12, 1);
  document.getElementById("calendar-prev-btn").disabled = new Date(year, month - 1, 1) < minMonth;
  document.getElementById("calendar-next-btn").disabled = new Date(year, month + 1, 1) > maxMonth;

  const firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7; // semana a começar na 2ª feira
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const todayKey = new Date().toISOString().slice(0, 10);

  grid.innerHTML = "";
  for (let i = 0; i < firstWeekday; i++) {
    grid.appendChild(document.createElement("div"));
  }
  for (let day = 1; day <= daysInMonth; day++) {
    const key = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    const entries = calendarUpcomingByDate.get(key) || [];
    const hasAired = entries.some((e) => e.aired);
    const hasUpcoming = entries.some((e) => !e.aired);

    let marker = "";
    if (entries.length > 1) {
      marker = `<span class="calendar-day-badge${hasUpcoming ? "" : " is-aired"}">${entries.length}</span>`;
    } else if (entries.length === 1) {
      marker = `<span class="calendar-day-dot${hasAired && !hasUpcoming ? " is-aired" : ""}"></span>`;
    }

    const cell = document.createElement("button");
    cell.type = "button";
    cell.className = "calendar-day-cell";
    if (key === todayKey) cell.classList.add("is-today");
    if (key === calendarSelectedKey) cell.classList.add("is-selected");
    cell.innerHTML = `<span>${day}</span>${marker}`;
    cell.addEventListener("click", () => {
      calendarSelectedKey = key;
      renderCalendarMonth();
    });
    grid.appendChild(cell);
  }

  renderCalendarDayPanel();
}

function renderCalendarDayPanel() {
  const title = document.getElementById("calendar-day-title");
  const list = document.getElementById("calendar-day-list");
  if (!calendarSelectedKey) return;

  title.textContent = new Date(`${calendarSelectedKey}T00:00:00`).toLocaleDateString("pt-PT", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  const entries = calendarUpcomingByDate.get(calendarSelectedKey) || [];
  if (!entries.length) {
    list.innerHTML = `<div class="empty-state">Sem episódios a estrear neste dia.</div>`;
    return;
  }
  const todayKey = new Date().toISOString().slice(0, 10);
  list.innerHTML = entries
    .map(({ show, episode, aired }) => {
      const relative = calendarRelativeLabel(todayKey, calendarSelectedKey);
      const tagClass = aired ? "is-aired" : "is-upcoming";
      const tagLabel = aired ? `saiu ${relative}` : relative;
      return `
        <div class="calendar-item" data-id="${show.id}" data-type="tv">
          <img class="calendar-poster" src="${posterUrl(show.poster_path)}" alt="">
          <div class="calendar-info">
            <div class="calendar-show-title">${escapeHtml(show.title)}</div>
            <div class="calendar-episode-info">T${episode.season_number}E${episode.episode_number}${episode.name ? `, ${escapeHtml(episode.name)}` : ""}</div>
            <div class="calendar-item-tag ${tagClass}">${tagLabel}</div>
          </div>
        </div>
      `;
    })
    .join("");
  list.querySelectorAll(".calendar-item").forEach((el) => {
    el.addEventListener("click", () => openModal(Number(el.dataset.id), el.dataset.type));
  });
}

document.getElementById("calendar-prev-btn").addEventListener("click", () => {
  calendarViewDate = new Date(calendarViewDate.getFullYear(), calendarViewDate.getMonth() - 1, 1);
  renderCalendarMonth();
});

document.getElementById("calendar-next-btn").addEventListener("click", () => {
  calendarViewDate = new Date(calendarViewDate.getFullYear(), calendarViewDate.getMonth() + 1, 1);
  renderCalendarMonth();
});

