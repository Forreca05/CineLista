// ---------- Partilha com imagem (cartão gerado em canvas) ----------
// Desenha um cartão vertical (poster + título + avaliação + marca CineLista) e usa a Web Share
// API (com ficheiro de imagem) quando disponível; sem isso, cai para download da imagem.
function loadImageForCanvas(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

async function shareItemCard(item, userRating) {
  const shareBtn = document.getElementById("modal-share-btn");
  const originalLabel = shareBtn.textContent;
  shareBtn.textContent = "A gerar imagem...";
  shareBtn.disabled = true;

  try {
    const width = 800;
    const height = 1150;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");

    // Fundo, para o caso do poster não carregar (CORS/offline)
    ctx.fillStyle = "#0B0E14";
    ctx.fillRect(0, 0, width, height);

    try {
      const poster = await loadImageForCanvas(posterUrl(item.poster_path));
      ctx.drawImage(poster, 0, 0, width, height - 190);
    } catch (err) {
      console.error(err);
    }

    const gradient = ctx.createLinearGradient(0, height - 320, 0, height);
    gradient.addColorStop(0, "rgba(11,14,20,0)");
    gradient.addColorStop(1, "#0B0E14");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, height - 320, width, 320);

    ctx.textAlign = "left";
    ctx.fillStyle = "#F5F5F0";
    ctx.font = "700 44px Inter, sans-serif";
    wrapCanvasText(ctx, item.title, 36, height - 190, width - 72, 50);

    ctx.fillStyle = "#C8FA3C";
    ctx.font = "600 30px Inter, sans-serif";
    const year = (item.release_date || "").slice(0, 4);
    const ratingLine = `★ ${item.vote_average ? item.vote_average.toFixed(1) : "-"}  ·  ${year || "-"}`;
    ctx.fillText(ratingLine, 36, height - 95);

    if (userRating) {
      ctx.fillStyle = "#F5F5F0";
      ctx.font = "28px Inter, sans-serif";
      ctx.fillText(`A minha nota: ${"★".repeat(userRating)}${"☆".repeat(5 - userRating)}`, 36, height - 55);
    }

    ctx.fillStyle = "rgba(245,245,240,0.7)";
    ctx.font = "600 24px Inter, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText("CineLista", width - 36, 46);

    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
    if (!blob) throw new Error("Não foi possível gerar a imagem.");

    const file = new File([blob], `cinelista-${item.id}.png`, { type: "image/png" });
    const shareText = `${item.title} — a ver na CineLista`;

    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: item.title, text: shareText });
    } else {
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `cinelista-${item.id}.png`;
      a.click();
      URL.revokeObjectURL(url);
      showToast("Imagem descarregada — a partilha direta não é suportada neste navegador.", "info");
    }
  } catch (err) {
    if (err.name !== "AbortError") {
      console.error(err);
      showToast("Não foi possível gerar a imagem de partilha.", "error");
    }
  } finally {
    shareBtn.textContent = originalLabel;
    shareBtn.disabled = false;
  }
}

function wrapCanvasText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(" ");
  let line = "";
  const lines = [];
  words.forEach((word) => {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  });
  if (line) lines.push(line);
  const startY = y - (lines.length - 1) * lineHeight;
  lines.slice(0, 3).forEach((l, i) => ctx.fillText(l, x, startY + i * lineHeight));
}

