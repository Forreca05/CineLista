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
  const originalLabel = shareBtn.innerHTML;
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
    ctx.fillStyle = "#0F2225";
    ctx.fillRect(0, 0, width, height);

    try {
      const poster = await loadImageForCanvas(posterUrl(item.poster_path));
      ctx.drawImage(poster, 0, 0, width, height - 190);
    } catch (err) {
      console.error(err);
    }

    const gradient = ctx.createLinearGradient(0, height - 320, 0, height);
    gradient.addColorStop(0, "rgba(15,34,37,0)");
    gradient.addColorStop(1, "#0F2225");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, height - 320, width, 320);

    ctx.textAlign = "left";
    ctx.fillStyle = "#F5F5F0";
    ctx.font = "700 44px Barlow, sans-serif";
    wrapCanvasText(ctx, item.title, 36, height - 190, width - 72, 50);

    ctx.fillStyle = "#FFDF57";
    ctx.font = "600 30px Barlow, sans-serif";
    const year = (item.release_date || "").slice(0, 4);
    const ratingLine = `★ ${item.vote_average ? item.vote_average.toFixed(1) : "-"}   ${year || "-"}`;
    ctx.fillText(ratingLine, 36, height - 95);

    if (userRating) {
      ctx.fillStyle = "#F5F5F0";
      ctx.font = "28px Barlow, sans-serif";
      ctx.fillText(`A minha nota: ${"★".repeat(userRating)}${"☆".repeat(5 - userRating)}`, 36, height - 55);
    }

    ctx.fillStyle = "rgba(245,245,240,0.7)";
    ctx.font = "600 24px Barlow, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText("CineLista", width - 36, 46);

    await deliverCanvas(canvas, `cinelista-${item.id}.png`, item.title);
  } catch (err) {
    if (err.name !== "AbortError") {
      console.error(err);
      showToast("Não foi possível gerar a imagem de partilha.", "error");
    }
  } finally {
    shareBtn.innerHTML = originalLabel;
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


async function deliverCanvas(canvas, filename, title) {
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("Não foi possível gerar a imagem.");
  const file = new File([blob], filename, { type: "image/png" });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    await navigator.share({ files: [file], title });
    return;
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast("Imagem guardada nas transferências.", "success");
}

// Uma memória como imagem: o fotograma entre barras pretas, com a frase em legenda.
async function shareMemoryImage(memory, btn) {
  btn.disabled = true;
  try {
    await document.fonts.ready;
    const [width, height, bar] = [1600, 900, 100];
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, width, height);
    try {
      const img = await loadImageForCanvas(stillUrl(memory));
      const areaH = height - bar * 2;
      const scale = Math.max(width / img.width, areaH / img.height);
      const [sw, sh] = [width / scale, areaH / scale];
      ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, 0, bar, width, areaH);
    } catch (err) {
      console.error(err);
    }
    if (memory.text) {
      ctx.font = "italic 500 52px Barlow, sans-serif";
      ctx.textAlign = "center";
      ctx.lineJoin = "round";
      ctx.lineWidth = 9;
      ctx.strokeStyle = "rgba(0,0,0,0.85)";
      const lines = canvasLines(ctx, memory.text, width - 280);
      lines.forEach((line, i) => {
        const y = height - bar - 44 - (lines.length - 1 - i) * 62;
        ctx.strokeText(line, width / 2, y);
        ctx.fillStyle = "#FFE45C";
        ctx.fillText(line, width / 2, y);
      });
    }
    ctx.fillStyle = "#FFF";
    ctx.textAlign = "left";
    ctx.font = "600 30px Barlow, sans-serif";
    const year = (memory.release_date || "").slice(0, 4);
    ctx.fillText(`${memory.title}${year ? ` (${year})` : ""}`, 50, height - 38, width - 320);
    ctx.textAlign = "right";
    ctx.fillStyle = "rgba(255,255,255,0.65)";
    ctx.fillText("CineLista", width - 50, height - 38);
    await deliverCanvas(canvas, `memoria-${memory.id}.png`, memory.title);
  } catch (err) {
    if (err.name !== "AbortError") {
      console.error(err);
      showToast("Não foi possível gerar a imagem.", "error");
    }
  } finally {
    btn.disabled = false;
  }
}

function canvasLines(ctx, text, maxWidth) {
  const lines = [];
  let line = "";
  text.split(/\s+/).forEach((word) => {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  });
  if (line) lines.push(line);
  return lines;
}
