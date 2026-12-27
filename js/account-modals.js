// ---------- Modais de autenticação e edição de perfil (+ exportar/importar dados) ----------
const authNameField = document.getElementById("auth-name-field");
const authName = document.getElementById("auth-name");
const authPasswordField = document.getElementById("auth-password-field");
const authIdLabel = document.getElementById("auth-id-label");
const authIntro = document.getElementById("auth-intro");
const authNote = document.getElementById("auth-note");
const authInfo = document.getElementById("auth-info");
const authForgotBtn = document.getElementById("auth-forgot-btn");

function openAuthModal(mode = "login") {
  authForm.reset();
  setAuthMode(mode);
  authOverlay.classList.remove("hidden");
  (mode === "register" && hasValidSupabase() ? authName : mode === "recover" ? authPassword : authUsername).focus();
}

function closeAuthModal() {
  authOverlay.classList.add("hidden");
}

function openPasswordRecovery() {
  openAuthModal("recover");
}

// login | register | forgot (pedir email) | recover (escolher nova palavra-passe)
function setAuthMode(mode) {
  state.authMode = mode;
  const cloud = hasValidSupabase();
  const titles = { login: "Entrar", register: "Criar conta", forgot: "Recuperar conta", recover: "Nova palavra-passe" };
  const actions = { login: "Entrar", register: "Criar conta", forgot: "Enviar email", recover: "Guardar palavra-passe" };
  authTitle.textContent = titles[mode];
  authSubmit.textContent = actions[mode];

  authNameField.classList.toggle("hidden", !(cloud && mode === "register"));
  authName.required = cloud && mode === "register";
  authUsername.closest("label").classList.toggle("hidden", mode === "recover");
  authUsername.required = mode !== "recover";
  authPasswordField.classList.toggle("hidden", mode === "forgot");
  authPassword.required = mode !== "forgot";
  authPassword.autocomplete = mode === "login" ? "current-password" : "new-password";
  authIdLabel.textContent = cloud ? "Email" : "Nome de utilizador";
  authUsername.autocomplete = cloud ? "email" : "username";
  authUsername.inputMode = cloud ? "email" : "text";

  authIntro.textContent =
    mode === "register"
      ? "Guarda o que viste, o que queres ver e os filmes que não queres esquecer."
      : mode === "forgot"
        ? "Enviamos-te um link para escolheres outra palavra-passe."
        : "";
  authIntro.classList.toggle("hidden", !authIntro.textContent);

  authSwitchText.textContent = mode === "register" ? "Já tens conta?" : mode === "login" ? "Ainda não tens conta?" : "";
  authSwitchBtn.textContent = mode === "login" ? "Criar conta" : "Entrar";
  authForgotBtn.classList.toggle("hidden", !(cloud && CINELISTA_CFG.passwordReset && mode === "login"));

  const localName = getLocalUsername();
  authNote.textContent = !cloud
    ? "A tua conta fica guardada só neste navegador."
    : localName
      ? `Tudo o que tens em "${localName}" neste navegador passa para esta conta.`
      : "A tua lista fica guardada na conta e aparece em todos os teus dispositivos.";
  authError.classList.add("hidden");
  authInfo.classList.add("hidden");
}

function showAuthError(message) {
  authError.textContent = message;
  authError.classList.remove("hidden");
}

authSwitchBtn.addEventListener("click", () => setAuthMode(state.authMode === "login" ? "register" : "login"));
authForgotBtn.addEventListener("click", () => setAuthMode("forgot"));
authBtn.addEventListener("click", () => openAuthModal("login"));
document.querySelectorAll("[data-open-auth]").forEach((btn) => {
  btn.addEventListener("click", () => openAuthModal(btn.dataset.openAuth));
});
authClose.addEventListener("click", closeAuthModal);
authOverlay.addEventListener("click", (e) => {
  if (e.target === authOverlay) closeAuthModal();
});

async function submitAuth() {
  const id = authUsername.value.trim();
  const password = authPassword.value;
  const mode = state.authMode;

  if (!hasValidSupabase()) return mode === "login" ? loginLocal(id, password) : registerLocal(id, password);

  if (mode === "forgot") {
    const { error } = await getSupabaseClient().auth.resetPasswordForEmail(id, { redirectTo: location.origin + location.pathname });
    return error ? { ok: false, error: authErrorMessage(error) } : { ok: false, info: `Se houver uma conta com ${id}, o email chega dentro de minutos.` };
  }
  if (mode !== "login" && password.length < MIN_PASSWORD) {
    return { ok: false, error: `A palavra-passe precisa de pelo menos ${MIN_PASSWORD} caracteres.` };
  }
  if (mode === "recover") {
    const { error } = await getSupabaseClient().auth.updateUser({ password });
    return error ? { ok: false, error: authErrorMessage(error) } : { ok: true };
  }
  if (!id.includes("@")) {
    // Contas antigas, só deste navegador: ainda dá para entrar nelas e depois passá-las para a nuvem.
    if (mode === "login" && getUsers()[id]) return loginLocal(id, password);
    return { ok: false, error: "Escreve o teu email completo." };
  }
  return mode === "login" ? loginCloud(id, password) : registerCloud(authName.value.trim(), id, password);
}

authForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const label = authSubmit.textContent;
  authError.classList.add("hidden");
  authInfo.classList.add("hidden");
  authSubmit.disabled = true;
  authSubmit.textContent = "Um momento...";

  let result;
  try {
    result = await submitAuth();
  } catch (err) {
    console.error(err);
    result = { ok: false, error: authErrorMessage(err) };
  }
  authSubmit.disabled = false;
  authSubmit.textContent = label;

  if (result.info) {
    authInfo.textContent = result.info;
    authInfo.classList.remove("hidden");
    return;
  }
  if (!result.ok) return showAuthError(result.error);

  closeAuthModal();
  refreshAuthUI();
  refreshCurrentView();
});

// ---------- Menu da conta ----------
userAvatar.addEventListener("click", () => userDropdown.classList.toggle("hidden"));

document.addEventListener("click", (e) => {
  if (!userMenu.contains(e.target)) userDropdown.classList.add("hidden");
});

logoutBtn.addEventListener("click", logoutUser);

document.getElementById("sync-status").addEventListener("click", () => {
  if (!isCloudAccount()) return hasValidSupabase() && openAuthModal("register");
  if (syncState === "expired") openAuthModal("login");
  else syncNow();
});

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

profileForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const result = await updateProfile(profileUsername.value.trim(), profilePassword.value, pendingAvatar);
  if (!result.ok) {
    profileError.textContent = result.error;
    profileError.classList.remove("hidden");
    return;
  }
  closeProfileModal();
  refreshAuthUI();
  if (state.view === "profile") refreshCurrentView();
  showToast("Alterações guardadas.", "success");
});

deleteAccountBtn.addEventListener("click", async () => {
  if (!confirm("Tens a certeza que queres eliminar a tua conta? Isto apaga a tua lista, histórico, notas, memórias, tops e comentários para sempre.")) return;
  const result = await deleteAccount();
  if (!result.ok) return showToast(result.error, "error");
  closeProfileModal();
  refreshAuthUI();
  showView("discover");
  showToast("Conta eliminada.", "success");
});

exportDataBtn.addEventListener("click", () => {
  const username = getCurrentUsername();
  const { watchlist, watched, memories, sections, tops } = getCurrentUserData();
  const blob = new Blob([JSON.stringify({ username, watchlist, watched, memories, sections, tops }, null, 2)], {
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
    const keys = ["watchlist", "watched", "memories", "sections", "tops"].filter((k) => Array.isArray(parsed[k]));
    if (!keys.length) throw new Error("Sem listas no ficheiro.");
    if (!confirm("Importar substitui o que tens agora pelo que está no ficheiro. Continuar?")) return;
    updateUserData((user) => keys.forEach((k) => (user[k] = parsed[k])));
    refreshCurrentView();
    showToast("Dados importados.", "success");
  } catch (err) {
    showToast("Este ficheiro não é uma cópia de dados da CineLista.", "error");
    console.error(err);
  } finally {
    importFileInput.value = "";
  }
});
