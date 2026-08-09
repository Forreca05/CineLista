// ---------- Botão flutuante "voltar ao topo" ----------
const scrollTopBtn = document.getElementById("scroll-top-btn");
const SCROLL_TOP_THRESHOLD = 500;

window.addEventListener(
  "scroll",
  () => {
    scrollTopBtn.classList.toggle("visible", window.scrollY > SCROLL_TOP_THRESHOLD);
  },
  { passive: true }
);

scrollTopBtn.addEventListener("click", () => {
  window.scrollTo({ top: 0, behavior: "smooth" });
});
