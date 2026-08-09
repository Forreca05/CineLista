// ---------- Modais de autenticação e edição de perfil (+ exportar/importar dados) ----------
function openAuthModal(mode = "login") {
  state.authMode = mode;
  applyAuthMode();
  authError.classList.add("hidden");
  authForm.reset();
  authOverlay.classList.remove("hidden");
}

function closeAuthModal() {
  authOverlay.classList.add("hidden");
}

function applyAuthMode() {
  if (state.authMode === "login") {
    authTitle.textContent = "Entrar";
    authSubmit.textContent = "Entrar";
    authSwitchText.textContent = "Ainda não tens conta?";
    authSwitchBtn.textContent = "Regista-te";
  } else {
    authTitle.textContent = "Criar conta";
    authSubmit.textContent = "Registar";
    authSwitchText.textContent = "Já tens conta?";
    authSwitchBtn.textContent = "Entra";
  }
}

authSwitchBtn.addEventListener("click", () => {
  state.authMode = state.authMode === "login" ? "register" : "login";
  applyAuthMode();
  authError.classList.add("hidden");
});

authBtn.addEventListener("click", () => openAuthModal("login"));
authClose.addEventListener("click", closeAuthModal);
authOverlay.addEventListener("click", (e) => {
  if (e.target === authOverlay) closeAuthModal();
});

authForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const username = authUsername.value.trim();
  const password = authPassword.value;
  if (!username || !password) return;

  const result =
    state.authMode === "login" ? loginUser(username, password) : registerUser(username, password);

  if (!result.ok) {
    authError.textContent = result.error;
    authError.classList.remove("hidden");
    return;
  }

  closeAuthModal();
  refreshAuthUI();
  refreshCurrentView();
});

userAvatar.addEventListener("click", () => {
  userDropdown.classList.toggle("hidden");
});

document.addEventListener("click", (e) => {
  if (!userMenu.contains(e.target)) userDropdown.classList.add("hidden");
});

logoutBtn.addEventListener("click", logoutUser);

document.getElementById("view-profile-btn").addEventListener("click", () => {
  userDropdown.classList.add("hidden");
  showView("profile");
});

let pendingAvatar; // undefined = sem alterações, null = remover foto, string (dataURL) = nova foto

editProfileBtn.addEventListener("click", () => {
  userDropdown.classList.add("hidden");
  profileUsername.value = getCurrentUsername();
  profilePassword.value = "";
  profileError.classList.add("hidden");
  pendingAvatar = undefined;
  const currentAvatar = getCurrentUserData()?.avatar;
  renderAvatarEl(profileAvatarPreview, currentAvatar, getCurrentUsername());
  profileAvatarRemove.classList.toggle("hidden", !currentAvatar);
  profileOverlay.classList.remove("hidden");
});

profileAvatarInput.addEventListener("change", async () => {
  const file = profileAvatarInput.files[0];
  if (!file) return;
  try {
    pendingAvatar = await resizeImageFile(file);
    renderAvatarEl(profileAvatarPreview, pendingAvatar, profileUsername.value);
    profileAvatarRemove.classList.remove("hidden");
  } catch (err) {
    showToast("Não foi possível carregar essa imagem.", "error");
    console.error(err);
  } finally {
    profileAvatarInput.value = "";
  }
});

profileAvatarRemove.addEventListener("click", () => {
  pendingAvatar = null;
  renderAvatarEl(profileAvatarPreview, null, profileUsername.value);
  profileAvatarRemove.classList.add("hidden");
});

function closeProfileModal() {
  profileOverlay.classList.add("hidden");
}

profileClose.addEventListener("click", closeProfileModal);
profileOverlay.addEventListener("click", (e) => {
  if (e.target === profileOverlay) closeProfileModal();
});

profileForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const oldUsername = getCurrentUsername();
  const newUsername = profileUsername.value.trim();
  const newPassword = profilePassword.value;

  const result = updateProfile(oldUsername, newUsername, newPassword, pendingAvatar);
  if (!result.ok) {
    profileError.textContent = result.error;
    profileError.classList.remove("hidden");
    return;
  }

  closeProfileModal();
  refreshAuthUI();
});

deleteAccountBtn.addEventListener("click", () => {
  if (!confirm("Tens a certeza que queres eliminar a tua conta? Isto apaga a tua watchlist, histórico e notas para sempre.")) return;
  deleteAccount(getCurrentUsername());
  closeProfileModal();
  refreshAuthUI();
  showView("discover");
});

exportDataBtn.addEventListener("click", () => {
  const username = getCurrentUsername();
  const data = getCurrentUserData();
  const blob = new Blob([JSON.stringify({ username, watchlist: data.watchlist, watched: data.watched }, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `cinelista-${username}.json`;
  a.click();
  URL.revokeObjectURL(url);
});

importDataBtn.addEventListener("click", () => importFileInput.click());

importFileInput.addEventListener("change", async () => {
  const file = importFileInput.files[0];
  if (!file) return;
  try {
    const parsed = JSON.parse(await file.text());
    updateUserData((user) => {
      user.watchlist = Array.isArray(parsed.watchlist) ? parsed.watchlist : user.watchlist;
      user.watched = Array.isArray(parsed.watched) ? parsed.watched : user.watched;
    });
    refreshCurrentView();
    showToast("Dados importados.", "success");
  } catch (err) {
    showToast("Ficheiro inválido.", "error");
    console.error(err);
  } finally {
    importFileInput.value = "";
  }
});

