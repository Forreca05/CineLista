// ---------- Arranque ----------
async function init() {
  refreshAuthUI();
  resumeCloudSession().catch((err) => {
    console.error(err);
    setSyncState("offline");
  });
  await checkApiConfigured();
  await loadGenres();

  // Volta à página onde a pessoa estava antes de recarregar; loadSharedListFromUrl() corre a
  // seguir e tem sempre prioridade se o URL trouxer um link de lista partilhada (?list=...).
  const lastView = localStorage.getItem(LAST_VIEW_KEY);
  if (lastView && lastView !== "discover" && RESTORABLE_VIEWS.includes(lastView)) {
    showView(lastView);
  } else {
    loadDiscover();
  }

  await loadSharedListFromUrl();
  checkAndNotifyUpcomingEpisodes();

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js").catch((err) => console.error(err));
  }
}

init();
