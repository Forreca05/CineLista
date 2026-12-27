// ---------- Notificações rápidas (toast) ----------
// Avisa e desaparece sozinho. `action` ({ label, onClick }) junta um botão, para sugestões que
// não justificam interromper com um confirm().
function showToast(message, type = "info", action = null) {
  const container = document.getElementById("toast-container");
  if (!container) return;

  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;
  toast.setAttribute("role", "status");
  toast.append(message);

  const close = () => {
    toast.classList.remove("show");
    setTimeout(() => toast.remove(), 250);
  };
  if (action) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "toast-action";
    btn.textContent = action.label;
    btn.addEventListener("click", () => {
      close();
      action.onClick();
    });
    toast.append(btn);
  }
  container.appendChild(toast);
  requestAnimationFrame(() => toast.classList.add("show"));
  setTimeout(close, action ? 8000 : 4200);
}
