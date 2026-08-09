// ---------- Anúncios (Google AdSense) ----------
// Auto ads trata da colocação automática sozinha (incluindo o próprio banner de consentimento
// RGPD, gerido na conta AdSense) — mas por isso o <script> tem de ser carregado dinamicamente
// aqui, em vez de estático no <head>, para conseguirmos decidir antes se a conta com sessão
// iniciada é a do dono do site e saltá-lo.
const ADSENSE_CLIENT = "ca-pub-1541358906058299";
// Esta conta nunca vê nem carrega anúncios — evita cliques/impressões acidentais nos teus
// próprios anúncios enquanto testas o site (o que a Google pode ler como tráfego inválido).
const ADSENSE_OWNER_USERNAME = "Forreca05";

function isAdsOwnerAccount() {
  return getCurrentUsername() === ADSENSE_OWNER_USERNAME;
}

// Injeta o script do AdSense (Auto ads incluído) — chamado uma única vez no arranque, exceto
// se tiveres sessão iniciada com a conta do dono do site.
function loadAdSenseScript() {
  if (!ADSENSE_CLIENT || isAdsOwnerAccount() || document.querySelector("script[data-adsense]")) return;
  const script = document.createElement("script");
  script.async = true;
  script.crossOrigin = "anonymous";
  script.dataset.adsense = "true";
  script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`;
  document.head.appendChild(script);
}

