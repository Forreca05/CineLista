// ---------- Contas ----------
// Há dois tipos de conta:
//  - na nuvem (Supabase): email + palavra-passe, funciona em qualquer dispositivo (ver cloud.js);
//  - local: só existe neste navegador. É o que se usa quando js/config.js não tem Supabase, e é
//    onde estão as contas criadas antes de haver contas na nuvem — que passam para lá ao registar.
// O resto da app não precisa de saber qual é: usa getCurrentUserData() e updateUserData().
const USERS_KEY = "cinelista_users";
const CURRENT_USER_KEY = "cinelista_current_user";
const MIN_PASSWORD = 8;

const DEFAULT_SECTIONS = [
  { id: "menace", name: "Menace", color: 0 },
  { id: "chorei", name: "Chorei", color: 1 },
  { id: "rever", name: "Tenho de rever", color: 2 },
];

const DEFAULT_TOPS = [
  { id: "filmes", name: "Filmes", items: [] },
  { id: "series", name: "Séries", items: [] },
];

function normalizeUserData(data) {
  ["watchlist", "watched", "memories"].forEach((key) => {
    if (!Array.isArray(data[key])) data[key] = [];
  });
  if (!Array.isArray(data.sections)) data.sections = DEFAULT_SECTIONS.map((s) => ({ ...s }));
  if (!Array.isArray(data.tops)) data.tops = DEFAULT_TOPS.map((t) => ({ ...t, items: [] }));
  return data;
}

function getUsers() {
  return JSON.parse(localStorage.getItem(USERS_KEY) || "{}");
}

function saveUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function getLocalUsername() {
  const username = localStorage.getItem(CURRENT_USER_KEY);
  return username && getUsers()[username] ? username : null;
}

function setLocalUsername(username) {
  if (username) localStorage.setItem(CURRENT_USER_KEY, username);
  else localStorage.removeItem(CURRENT_USER_KEY);
}

function isCloudAccount() {
  return !!readCloud();
}

function getCurrentUsername() {
  const cloud = readCloud();
  return cloud ? cloud.data.name : getLocalUsername();
}

function isLoggedIn() {
  return isCloudAccount() || !!getLocalUsername();
}

function getCurrentUserData() {
  const cloud = readCloud();
  if (cloud) return normalizeUserData(cloud.data);
  const username = getLocalUsername();
  return username ? normalizeUserData(getUsers()[username]) : null;
}

function updateUserData(mutatorFn) {
  try {
    const cloud = readCloud();
    if (cloud) {
      normalizeUserData(cloud.data);
      mutatorFn(cloud.data);
      cloud.dirty = true;
      writeCloud(cloud);
      scheduleSync();
      return;
    }
    const username = getLocalUsername();
    if (!username) return;
    const users = getUsers();
    mutatorFn(normalizeUserData(users[username]));
    saveUsers(users);
  } catch (err) {
    console.error(err);
    showToast("Não deu para guardar: o armazenamento do navegador está cheio ou bloqueado.", "error");
  }
}

// ---------- Contas locais ----------
function registerLocal(username, password) {
  const users = getUsers();
  if (users[username]) return { ok: false, error: "Esse nome de utilizador já existe." };
  users[username] = { password, watchlist: [], watched: [], avatar: null, createdAt: Date.now() };
  saveUsers(users);
  setLocalUsername(username);
  return { ok: true };
}

function loginLocal(username, password) {
  const user = getUsers()[username];
  if (!user || user.password !== password) return { ok: false, error: "Utilizador ou palavra-passe incorretos." };
  setLocalUsername(username);
  return { ok: true };
}

// ---------- Contas na nuvem ----------
function authErrorMessage(error) {
  const code = error?.code || "";
  const text = `${code} ${error?.message || ""}`.toLowerCase();
  if (text.includes("invalid login") || code === "invalid_credentials") return "Email ou palavra-passe incorretos.";
  if (text.includes("already")) return "Já existe uma conta com esse email. Entra em vez de criares outra.";
  if (text.includes("not confirmed")) return "Falta confirmares o email. Abre a mensagem que recebeste e tenta outra vez.";
  if (text.includes("weak") || text.includes("at least")) return "Escolhe uma palavra-passe mais forte.";
  if (text.includes("same_password") || text.includes("different from")) return "Essa já é a tua palavra-passe atual.";
  if (text.includes("reauthentication")) return "Por segurança, sai e volta a entrar antes de mudares a palavra-passe.";
  if (text.includes("rate") || error?.status === 429) return "Demasiadas tentativas seguidas. Espera um minuto e tenta outra vez.";
  if (text.includes("email") && text.includes("invalid")) return "Esse email não parece válido.";
  if (text.includes("signups not allowed") || text.includes("disabled")) return "O registo está desligado neste momento.";
  if (text.includes("fetch")) return "Sem ligação ao servidor. Verifica a internet e tenta outra vez.";
  return "Não foi possível concluir. Tenta outra vez daqui a pouco.";
}

async function registerCloud(name, email, password) {
  const { data, error } = await getSupabaseClient().auth.signUp({ email, password, options: { data: { name } } });
  if (error) return { ok: false, error: authErrorMessage(error) };
  if (!data.session) return { ok: false, info: `Conta criada. Abre o email que enviámos para ${email}, confirma e depois entra aqui.` };
  await adoptCloudSession(data.user, name);
  return { ok: true };
}

async function loginCloud(email, password) {
  const { data, error } = await getSupabaseClient().auth.signInWithPassword({ email, password });
  if (error) return { ok: false, error: authErrorMessage(error) };
  await adoptCloudSession(data.user);
  return { ok: true };
}

// Prepara a cópia local da conta que acabou de entrar. Se havia uma conta local aberta, junta-lhe
// os dados; em caso de conflito fica o que já estava na nuvem. A local só é apagada depois de
// tudo estar mesmo gravado do outro lado.
async function adoptCloudSession(user, name) {
  const previous = readCloud();
  if (previous?.id !== user.id) {
    const displayName = name || user.user_metadata?.name || user.email.split("@")[0];
    writeCloud({
      id: user.id,
      email: user.email,
      data: normalizeUserData({ name: displayName.slice(0, 40), avatar: null, createdAt: Date.now() }),
      base: null,
      version: 0,
      dirty: true,
    });
  }
  await syncNow();

  const localName = getLocalUsername();
  if (!localName) return;
  const { password: _ignored, ...localData } = getUsers()[localName];
  updateUserData((data) => {
    const avatar = data.avatar || localData.avatar || null;
    const createdAt = Math.min(data.createdAt || Date.now(), localData.createdAt || Date.now());
    const merged = mergeUserData(null, data, localData);
    Object.assign(data, merged, { name: data.name, avatar, createdAt });
    // mergeUserData dá prioridade ao 1.º lado nas listas; aqui esse lado é a nuvem.
  });
  setLocalUsername(null);
  if (await syncNow()) {
    const users = getUsers();
    delete users[localName];
    saveUsers(users);
    showToast(`Os dados de "${localName}" passaram para a tua conta.`, "success");
  }
}

// No arranque: confirma que a sessão ainda é válida e traz o que mudou noutros dispositivos.
async function resumeCloudSession() {
  const client = getSupabaseClient();
  if (!client) return;
  client.auth.onAuthStateChange((event) => {
    if (event === "PASSWORD_RECOVERY") setTimeout(openPasswordRecovery, 0);
  });
  const { data } = await client.auth.getSession();
  if (data.session && readCloud()?.id !== data.session.user.id) {
    await adoptCloudSession(data.session.user); // ex.: voltou do link de confirmação do email
    refreshAuthUI();
    refreshCurrentView();
  } else if (isCloudAccount()) {
    await syncNow();
  }
}

async function logoutUser() {
  userDropdown.classList.add("hidden");
  if (isCloudAccount()) {
    if (readCloud().dirty) await syncNow();
    if (readCloud()?.dirty && !confirm("Há alterações que ainda não foram sincronizadas e vão perder-se. Sair na mesma?")) return;
    writeCloud(null);
    await getSupabaseClient()?.auth.signOut({ scope: "local" });
  } else {
    setLocalUsername(null);
  }
  refreshAuthUI();
  showView("discover");
}

// avatarChange: undefined = não mexer, null = remover foto, string (dataURL) = nova foto
async function updateProfile(newName, newPassword, avatarChange) {
  if (!newName) return { ok: false, error: "O nome não pode ficar vazio." };
  if (newPassword && newPassword.length < MIN_PASSWORD) {
    return { ok: false, error: `A palavra-passe precisa de pelo menos ${MIN_PASSWORD} caracteres.` };
  }

  if (isCloudAccount()) {
    if (newPassword) {
      const { error } = await getSupabaseClient().auth.updateUser({ password: newPassword });
      if (error) return { ok: false, error: authErrorMessage(error) };
    }
    updateUserData((data) => {
      data.name = newName;
      if (avatarChange !== undefined) data.avatar = avatarChange;
    });
    return { ok: true };
  }

  const users = getUsers();
  const oldName = getLocalUsername();
  if (newName !== oldName) {
    if (users[newName]) return { ok: false, error: "Esse nome de utilizador já existe." };
    users[newName] = users[oldName];
    delete users[oldName];
  }
  if (newPassword) users[newName].password = newPassword;
  if (avatarChange !== undefined) users[newName].avatar = avatarChange;
  saveUsers(users);
  setLocalUsername(newName);
  return { ok: true };
}

async function deleteAccount() {
  if (isCloudAccount()) {
    const client = getSupabaseClient();
    const { error } = await client.rpc("cinelista_delete_account");
    if (error) {
      console.error(error);
      return { ok: false, error: "Não foi possível eliminar a conta. Tenta outra vez." };
    }
    writeCloud(null);
    await client.auth.signOut({ scope: "local" });
    return { ok: true };
  }
  const users = getUsers();
  delete users[getLocalUsername()];
  saveUsers(users);
  setLocalUsername(null);
  return { ok: true };
}

// ---------- Avatar ----------
// Redimensiona e recorta a imagem para um quadrado pequeno antes de guardar
function resizeImageFile(file, size = 160) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const side = Math.min(img.width, img.height);
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        canvas.getContext("2d").drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size);
        resolve(canvas.toDataURL("image/jpeg", 0.85));
      };
      img.onerror = () => reject(new Error("Imagem inválida."));
      img.src = reader.result;
    };
    reader.onerror = () => reject(new Error("Não foi possível ler o ficheiro."));
    reader.readAsDataURL(file);
  });
}

function renderAvatarEl(el, avatarUrl, username) {
  const valid = /^data:image\//.test(avatarUrl || "");
  el.style.backgroundImage = valid ? `url("${avatarUrl}")` : "";
  el.textContent = valid ? "" : (username || "?").charAt(0);
}
