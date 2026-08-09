// ---------- Notificações rápidas (toast) ----------
// Usado no lugar de alert() sempre que só é preciso avisar de algo (sucesso ou erro) sem pedir
// uma decisão — confirm() continua a ser usado onde é mesmo preciso um sim/não (ex.: apagar
// conta). Um alert() pára a página até se clicar OK; isto aparece, avisa, e desaparece sozinho.
function showToast(message, type = "info") {
  const container = document.getElementById("toast-container");
  if (!container) return;

  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  container.appendChild(toast);

  requestAnimationFrame(() => toast.classList.add("show"));
  setTimeout(() => {
    toast.classList.remove("show");
    setTimeout(() => toast.remove(), 250);
  }, 4200);
}
