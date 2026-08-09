// ---------- Notificações locais de novos episódios ----------
// Sem servidor push, só conseguimos avisar enquanto a app está aberta no browser: ao iniciar
// (uma vez por dia, no máximo) verificamos se alguma série da watchlist estreia episódio hoje.
const NOTIFIED_EPISODES_KEY = "cinelista_notified_episodes";
const NOTIFY_LAST_CHECK_KEY = "cinelista_notify_last_check";

function updateNotifyIcon() {
  if (!("Notification" in window)) {
    notifyIconBtn.classList.add("hidden");
    return;
  }
  const granted = Notification.permission === "granted";
  notifyIconBtn.textContent = granted ? "🔔" : "🔕";
  notifyIconBtn.title = granted
    ? "Notificações de novos episódios ativas"
    : "Ativar notificações de novos episódios";
}

async function checkAndNotifyUpcomingEpisodes(force = false) {
  if (!("Notification" in window) || Notification.permission !== "granted" || !isLoggedIn()) return;

  const todayKey = new Date().toISOString().slice(0, 10);
  if (!force && localStorage.getItem(NOTIFY_LAST_CHECK_KEY) === todayKey) return;
  localStorage.setItem(NOTIFY_LAST_CHECK_KEY, todayKey);

  const shows = getTrackedTvShows();
  if (!shows.length) return;

  const notified = new Set(JSON.parse(localStorage.getItem(NOTIFIED_EPISODES_KEY) || "[]"));

  try {
    const details = await Promise.all(shows.map((s) => tmdbFetch(`/tv/${s.id}`).catch(() => null)));
    details.forEach((d, i) => {
      const next = d?.next_episode_to_air;
      if (!next?.air_date || next.air_date !== todayKey) return;
      const key = `${shows[i].id}-S${next.season_number}E${next.episode_number}`;
      if (notified.has(key)) return;
      notified.add(key);
      new Notification(`${shows[i].title} — novo episódio hoje`, {
        body: `T${next.season_number}E${next.episode_number}${next.name ? ` — "${next.name}"` : ""}`,
        icon: "icons/icon-192.png",
      });
    });
    localStorage.setItem(NOTIFIED_EPISODES_KEY, JSON.stringify([...notified]));
  } catch (err) {
    console.error(err);
  }
}

notifyIconBtn.addEventListener("click", async () => {
  if (!("Notification" in window)) return;
  if (Notification.permission === "denied") {
    alert("As notificações estão bloqueadas nas definições do navegador para este site.");
    return;
  }
  if (Notification.permission === "default") {
    await Notification.requestPermission();
    updateNotifyIcon();
    if (Notification.permission === "granted") {
      new Notification("CineLista", { body: "Notificações ativas — avisamos-te quando estrear um episódio novo de uma série na tua watchlist." });
      checkAndNotifyUpcomingEpisodes(true);
    }
    return;
  }
  alert("Notificações já ativas. Vais ser avisado quando uma série da tua watchlist tiver um episódio novo hoje (enquanto tiveres a CineLista aberta no navegador).");
});

logo.addEventListener("click", () => {
  showView("discover");
  window.scrollTo({ top: 0, behavior: "smooth" });
});
