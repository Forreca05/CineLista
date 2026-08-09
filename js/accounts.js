// ---------- Contas / armazenamento local ----------
const USERS_KEY = "cinelista_users";
const CURRENT_USER_KEY = "cinelista_current_user";

function getUsers() {
  return JSON.parse(localStorage.getItem(USERS_KEY) || "{}");
}

function saveUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function getCurrentUsername() {
  return localStorage.getItem(CURRENT_USER_KEY);
}

function setCurrentUsername(username) {
  if (username) localStorage.setItem(CURRENT_USER_KEY, username);
  else localStorage.removeItem(CURRENT_USER_KEY);
}

function isLoggedIn() {
  return !!getCurrentUsername();
}

function getCurrentUserData() {
  const username = getCurrentUsername();
  if (!username) return null;
  const users = getUsers();
  return users[username];
}

function updateUserData(mutatorFn) {
  const username = getCurrentUsername();
  if (!username) return;
  const users = getUsers();
  mutatorFn(users[username]);
  saveUsers(users);
}

function registerUser(username, password) {
  const users = getUsers();
  if (users[username]) return { ok: false, error: "Esse nome de utilizador já existe." };
  users[username] = { password, watchlist: [], watched: [], avatar: null, createdAt: Date.now() };
  saveUsers(users);
  setCurrentUsername(username);
  return { ok: true };
}

function loginUser(username, password) {
  const users = getUsers();
  const user = users[username];
  if (!user || user.password !== password) {
    return { ok: false, error: "Utilizador ou palavra-passe incorretos." };
  }
  setCurrentUsername(username);
  return { ok: true };
}

function logoutUser() {
  setCurrentUsername(null);
  refreshAuthUI();
  showView("discover");
}

// avatarChange: undefined = não mexer, null = remover foto, string (dataURL) = nova foto
function updateProfile(oldUsername, newUsername, newPassword, avatarChange) {
  const users = getUsers();
  if (newUsername !== oldUsername) {
    if (!newUsername) return { ok: false, error: "O nome de utilizador não pode ficar vazio." };
    if (users[newUsername]) return { ok: false, error: "Esse nome de utilizador já existe." };
    users[newUsername] = users[oldUsername];
    delete users[oldUsername];
  }
  if (newPassword) users[newUsername].password = newPassword;
  if (avatarChange !== undefined) users[newUsername].avatar = avatarChange;
  saveUsers(users);
  if (newUsername !== oldUsername) setCurrentUsername(newUsername);
  return { ok: true };
}

// Redimensiona e recorta a imagem para um quadrado pequeno antes de guardar em localStorage
function resizeImageFile(file, size = 160) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const side = Math.min(img.width, img.height);
        const sx = (img.width - side) / 2;
        const sy = (img.height - side) / 2;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        canvas.getContext("2d").drawImage(img, sx, sy, side, side, 0, 0, size, size);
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
  if (avatarUrl) {
    el.style.backgroundImage = `url("${avatarUrl}")`;
    el.textContent = "";
  } else {
    el.style.backgroundImage = "";
    el.textContent = (username || "?").charAt(0);
  }
}

function deleteAccount(username) {
  const users = getUsers();
  delete users[username];
  saveUsers(users);
  setCurrentUsername(null);
}

