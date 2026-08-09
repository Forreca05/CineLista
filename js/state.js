// ---------- Estado global + referências aos elementos do DOM ----------
// Carregado primeiro de propósito: os restantes ficheiros (todos scripts clássicos, não
// módulos ES, por isso partilham o mesmo scope global) assumem que `state` e estes elementos
// já existem quando correm.
const state = {
  type: "movie", // "movie", "tv" ou "anime" (séries/filmes japoneses de animação, servidos via /tv ou /movie)
  query: "",
  view: "discover", // discover | watchlist | stats
  listTab: "towatch", // towatch | watching | watched
  watchlistCategory: "all", // all | movie | tv | anime
  extrasTab: "lists", // lists | classics | quiz
  genres: { movie: {}, tv: {} },
  authMode: "login", // login | register
  genreFilter: "",
  providerFilter: "",
  sortFilter: "popularity.desc",
  page: 1,
  totalPages: 1,
  apiConfigured: null,
};

// ---------- Elementos ----------
const grid = document.getElementById("grid");
const loading = document.getElementById("loading");
const sectionTitle = document.getElementById("section-title");
const apiKeyWarning = document.getElementById("api-key-warning");
const searchForm = document.getElementById("search-form");
const searchInput = document.getElementById("search-input");
const typeTabs = document.getElementById("type-tabs");
const navLinks = document.querySelectorAll(".nav-link");

const modalOverlay = document.getElementById("modal-overlay");
const modalContent = document.getElementById("modal-content");
const modalClose = document.getElementById("modal-close");

const authBtn = document.getElementById("auth-btn");
const userMenu = document.getElementById("user-menu");
const userAvatar = document.getElementById("user-avatar");
const userDropdown = document.getElementById("user-dropdown");
const userNameLabel = document.getElementById("user-name-label");
const logoutBtn = document.getElementById("logout-btn");
const calendarIconBtn = document.getElementById("calendar-icon-btn");
const notifyIconBtn = document.getElementById("notify-icon-btn");
const logo = document.querySelector(".logo");

const authOverlay = document.getElementById("auth-overlay");
const authClose = document.getElementById("auth-close");
const authForm = document.getElementById("auth-form");
const authTitle = document.getElementById("auth-title");
const authUsername = document.getElementById("auth-username");
const authPassword = document.getElementById("auth-password");
const authError = document.getElementById("auth-error");
const authSubmit = document.getElementById("auth-submit");
const authSwitchText = document.getElementById("auth-switch-text");
const authSwitchBtn = document.getElementById("auth-switch-btn");

const editProfileBtn = document.getElementById("edit-profile-btn");
const profileOverlay = document.getElementById("profile-overlay");
const profileClose = document.getElementById("profile-close");
const profileForm = document.getElementById("profile-form");
const profileUsername = document.getElementById("profile-username");
const profilePassword = document.getElementById("profile-password");
const profileError = document.getElementById("profile-error");
const deleteAccountBtn = document.getElementById("delete-account-btn");
const profileAvatarPreview = document.getElementById("profile-avatar-preview");
const profileAvatarInput = document.getElementById("profile-avatar-input");
const profileAvatarRemove = document.getElementById("profile-avatar-remove");

const searchSuggestions = document.getElementById("search-suggestions");
const randomPickBtn = document.getElementById("random-pick-btn");
const exportDataBtn = document.getElementById("export-data-btn");
const importDataBtn = document.getElementById("import-data-btn");
const importFileInput = document.getElementById("import-file-input");

const hero = document.getElementById("hero");
const heroBackdrop = document.getElementById("hero-backdrop");
const heroTitle = document.getElementById("hero-title");
const heroOverview = document.getElementById("hero-overview");
const heroDetailsBtn = document.getElementById("hero-details-btn");
const heroWatchlistBtn = document.getElementById("hero-watchlist-btn");
const genreFilterSelect = document.getElementById("genre-filter");
const providerFilterSelect = document.getElementById("provider-filter");
const sortFilterSelect = document.getElementById("sort-filter");
const rowsContainer = document.getElementById("rows-container");
const loadMoreBtn = document.getElementById("load-more-btn");

const watchlistLoginRequired = document.getElementById("watchlist-login-required");
const watchlistContent = document.getElementById("watchlist-content");
const watchlistGrid = document.getElementById("watchlist-grid");
const shareListBtn = document.getElementById("share-list-btn");

