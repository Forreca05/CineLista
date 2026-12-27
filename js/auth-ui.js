// ---------- UI de autenticação ----------
function refreshAuthUI() {
  if (isLoggedIn()) {
    authBtn.classList.add("hidden");
    userMenu.classList.remove("hidden");
    calendarIconBtn.classList.remove("hidden");
    notifyIconBtn.classList.remove("hidden");
    updateNotifyIcon();
    const username = getCurrentUsername();
    renderAvatarEl(userAvatar, getCurrentUserData()?.avatar, username);
    userNameLabel.textContent = username;
  } else {
    authBtn.classList.remove("hidden");
    userMenu.classList.add("hidden");
    userDropdown.classList.add("hidden");
    calendarIconBtn.classList.add("hidden");
    notifyIconBtn.classList.add("hidden");
  }
  setSyncState(syncState);
  // Só carrega o AdSense se a conta ativa (ou nenhuma) não for a do dono do site — chamado aqui
  // porque refreshAuthUI() corre sempre que o estado de sessão muda (login, logout, arranque).
  loadAdSenseScript();
}

calendarIconBtn.addEventListener("click", () => showView("calendar"));

