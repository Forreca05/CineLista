// ---------- Ligação ao Supabase + sincronização da conta entre dispositivos ----------
// A app lê e escreve sempre numa cópia local (localStorage), por isso continua instantânea e
// funciona sem rede. Este ficheiro leva essa cópia para a base de dados e traz o que mudou
// noutros dispositivos. Guarda-se também a última versão sincronizada ("base"): comparando as
// três versões sabe-se o que mudou de cada lado, e uma alteração no telemóvel não apaga outra
// feita no computador.
const CLOUD_KEY = "cinelista_cloud";
const PROFILES_TABLE = "cinelista_profiles";
const CINELISTA_CFG = window.CINELISTA_CFG || {};

function hasValidSupabase() {
  return !!(CINELISTA_CFG.url && CINELISTA_CFG.key && window.supabase);
}

let supabaseClient = null;
function getSupabaseClient() {
  if (!hasValidSupabase()) return null;
  if (!supabaseClient) supabaseClient = window.supabase.createClient(CINELISTA_CFG.url, CINELISTA_CFG.key);
  return supabaseClient;
}

// { id, email, data, base, version, dirty }
function readCloud() {
  try {
    return JSON.parse(localStorage.getItem(CLOUD_KEY) || "null");
  } catch {
    return null;
  }
}

function writeCloud(cloud) {
  if (cloud) localStorage.setItem(CLOUD_KEY, JSON.stringify(cloud));
  else localStorage.removeItem(CLOUD_KEY);
}

// O Postgres devolve as chaves do JSON por outra ordem; comparar exige uma ordem fixa.
function stableJson(value) {
  if (Array.isArray(value)) return `[${value.map((v) => stableJson(v === undefined ? null : v)).join(",")}]`;
  if (value && typeof value === "object") {
    return `{${Object.keys(value)
      .filter((k) => value[k] !== undefined)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${stableJson(value[k])}`)
      .join(",")}}`;
  }
  return JSON.stringify(value === undefined ? null : value);
}

const MERGE_LISTS = {
  watchlist: (i) => `${i.type}:${i.id}`,
  watched: (i) => `${i.type}:${i.id}`,
  memories: (i) => `${i.type}:${i.id}`,
  sections: (i) => i.id,
};

function mergeUserData(base, local, remote) {
  const b = normalizeUserData({ ...(base || {}) });
  const l = normalizeUserData({ ...local });
  const r = normalizeUserData({ ...remote });
  const out = {};

  new Set([...Object.keys(r), ...Object.keys(l)]).forEach((key) => {
    if (MERGE_LISTS[key]) return;
    const localChanged = base && stableJson(l[key]) !== stableJson(b[key]);
    out[key] = localChanged || r[key] === undefined ? l[key] : r[key];
  });

  Object.entries(MERGE_LISTS).forEach(([key, idOf]) => {
    const index = (list) => new Map(list.map((i) => [idOf(i), i]));
    const [bm, lm, rm] = [index(b[key]), index(l[key]), index(r[key])];
    const merged = [];
    new Set([...rm.keys(), ...lm.keys()]).forEach((id) => {
      const localChanged = stableJson(lm.get(id)) !== stableJson(bm.get(id));
      const winner = localChanged ? lm.get(id) : rm.get(id);
      // Com base vazia (primeira vez neste dispositivo) nada foi apagado: junta-se tudo.
      const item = winner || (base ? null : rm.get(id));
      if (item) merged.push(item);
    });
    out[key] = merged;
  });
  return out;
}

let syncTimer = null;
let syncRunning = null;
let lastPull = 0;
let syncState = "ok"; // ok | saving | offline | expired

function setSyncState(next) {
  syncState = next;
  const el = document.getElementById("sync-status");
  if (!el) return;
  el.classList.toggle("hidden", !isLoggedIn());
  el.dataset.state = isCloudAccount() ? next : "local";
  el.textContent = !isCloudAccount()
    ? "Conta só neste navegador"
    : { ok: "Tudo guardado", saving: "A guardar...", offline: "Por sincronizar", expired: "Entra outra vez para sincronizar" }[next];
}

function scheduleSync(delay = 700) {
  if (!isCloudAccount()) return;
  clearTimeout(syncTimer);
  syncTimer = setTimeout(syncNow, delay);
}

// Um pedido de cada vez; quem chamar a meio espera pelo que está a decorrer e corre outro a seguir.
function syncNow() {
  clearTimeout(syncTimer);
  const run = (syncRunning || Promise.resolve()).then(runSync);
  syncRunning = run;
  run.finally(() => {
    if (syncRunning === run) syncRunning = null;
  });
  return run;
}

async function runSync() {
  const start = readCloud();
  const client = getSupabaseClient();
  if (!start || !client) return false;
  setSyncState("saving");
  try {
    const { data: auth } = await client.auth.getSession();
    if (!auth.session || auth.session.user.id !== start.id) {
      setSyncState("expired");
      return false;
    }

    for (let attempt = 0; attempt < 5; attempt++) {
      const { data: row, error } = await client.from(PROFILES_TABLE).select("data,version").eq("user_id", start.id).maybeSingle();
      if (error) throw error;
      const now = readCloud();
      if (!now || now.id !== start.id) return false; // saiu da conta entretanto

      let sent;
      let version;
      if (!row) {
        sent = now.data;
        version = 1;
        const { error: insertError } = await client.from(PROFILES_TABLE).insert({ user_id: start.id, data: sent, version });
        if (insertError?.code === "23505") continue; // outro dispositivo criou-o primeiro
        if (insertError) throw insertError;
      } else {
        sent = row.version === now.version ? now.data : mergeUserData(now.base, now.data, row.data);
        version = row.version;
        const changedHere = stableJson(sent) !== stableJson(now.data);
        writeCloud({ ...now, data: sent, base: row.data, version, dirty: true });
        if (changedHere) refreshAfterSync();
        if (stableJson(sent) !== stableJson(row.data)) {
          version = row.version + 1;
          const { data: updated, error: updateError } = await client
            .from(PROFILES_TABLE)
            .update({ data: sent, version, updated_at: new Date().toISOString() })
            .eq("user_id", start.id)
            .eq("version", row.version)
            .select("version");
          if (updateError) throw updateError;
          if (!updated.length) continue; // outro dispositivo gravou no meio: volta a ler e a juntar
        }
      }

      const after = readCloud();
      if (!after || after.id !== start.id) return false;
      const dirty = stableJson(after.data) !== stableJson(sent);
      writeCloud({ ...after, base: sent, version, dirty });
      if (dirty) continue;
      lastPull = Date.now();
      setSyncState("ok");
      return true;
    }
    throw new Error("Demasiados conflitos seguidos ao sincronizar.");
  } catch (err) {
    console.error(err);
    setSyncState("offline");
    return false;
  }
}

function refreshAfterSync() {
  refreshAuthUI();
  if (state.view === "discover") {
    renderContinueWatching();
    renderMemoryRecall();
  } else if (state.view !== "extras" && state.view !== "shared") {
    refreshCurrentView();
  }
}

window.addEventListener("online", () => scheduleSync(0));
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    if (readCloud()?.dirty) syncNow();
  } else if (Date.now() - lastPull > 30000) {
    scheduleSync(0);
  }
});
