/* Original letter artwork for Miso's crumpled notes.
   Paper palette: parcel cream, apricot, strawberry ink, wax.
   The artwork is drawn on a 1024 x 1280 canvas and mapped onto the crumpled
   sheet by the paper engine. Keep text short; the deck copy is meant to read
   like a tiny note, not a letter. */

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const LETTER_PRESETS = {
  hand: {
    paper: "#FFF9E9",
    back: "#F6E3B8",
    ink: "#592A35",
    date: "14 October",
    salutation: "Dear finder,",
    body: "I found your page in the pocket of my old coat. It was crumpled, but every word is still here. The address you wanted is not on it. The way home is. Take the long way round if you like. The kettle is on, and the window is open. P.S. If you are still reading this at 404, the little door is the slash at the top of the page. It was there the whole time. P.P.S. Do not fold this letter again. It has had enough.",
    signature: "— The Lost & Found",
    variant: "hand",
  },
  blue: {
    paper: "#D9E6EF",
    back: "#FFF4D8",
    ink: "#3B4A6B",
    date: "AIR MAIL · 17:17",
    salutation: "To the next person who gets lost,",
    body: "This page went missing on a Tuesday. It was last seen between /pricing and the back button. If found, do not read the whole thing. The short version is: you are not late, the page is just not here. The short way home is the little door at the top of the letter. P.S. The weather is fine. The page is not. P.P.S. Tell the next person the kettle is on.",
    signature: "— the pigeon",
    variant: "blue",
  },
  memo: {
    paper: "#FFF9E9",
    back: "#F6E3B8",
    ink: "#592A35",
    date: "MEMO · 17:17",
    salutation: "MISSING PAGE REPORT",
    body: "Last seen: Tuesday, 17:17. Description: one page, slightly overthought, last seen wearing a blue underline. If found: do not keep it. Do not read the whole thing. Go home. Note: you are not late. The page is not late. The slash at the top of the page will take you home. This memo has been returned to sender three times.",
    signature: "RETURN TO SENDER",
    variant: "memo",
  },
};

function wrapText(ctx, text, maxWidth) {
  const words = String(text || "").split(/\s+/).filter(Boolean);
  const lines = [];
  let line = "";
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = trial;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function setFont(g, weight, size, family) {
  g.font = `${weight} ${size}px ${family}`;
}

function fitText(g, text, maxWidth, weight, startSize, family, minSize = 20) {
  let size = startSize;
  do {
    setFont(g, weight, size, family);
    if (g.measureText(text).width <= maxWidth) break;
    size -= 2;
  } while (size > minSize);
  return size;
}

function drawMotif(g, preset, W, H) {
  const motif = preset.motif;
  if (!motif) return;
  const ink = preset.ink || "#592A35";
  g.save();
  g.globalAlpha = preset.motifAlpha ?? (preset.variant === "memo" ? 0.14 : 0.2);
  g.strokeStyle = ink;
  g.fillStyle = ink;
  g.lineWidth = 5;
  g.lineCap = "round";
  g.lineJoin = "round";
  g.translate(preset.motifX ?? W * 0.31, preset.motifY ?? H * 0.84);
  g.rotate(preset.motifRotate ?? -0.1);
  const scale = preset.motifScale ?? 1;
  g.scale(scale, scale);

  if (motif === "fish") {
    g.beginPath();
    g.ellipse(-8, 0, 92, 50, -0.08, 0, Math.PI * 2);
    g.stroke();
    g.beginPath();
    g.moveTo(72, 2);
    g.quadraticCurveTo(122, -54, 156, -45);
    g.quadraticCurveTo(136, 0, 156, 45);
    g.quadraticCurveTo(120, 53, 72, 2);
    g.stroke();
    g.beginPath();
    g.arc(-48, -12, 4.2, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.moveTo(-18, -38);
    g.quadraticCurveTo(-34, 0, -18, 38);
    g.stroke();
    for (const [bx, by, br] of [
      [146, -92, 7],
      [176, -118, 5],
      [194, -147, 3.4],
    ]) {
      g.beginPath();
      g.arc(bx, by, br, 0, Math.PI * 2);
      g.stroke();
    }
  } else if (motif === "moon") {
    g.beginPath();
    g.moveTo(-24, -76);
    g.bezierCurveTo(58, -64, 58, 64, -24, 76);
    g.bezierCurveTo(18, 42, 18, -42, -24, -76);
    g.stroke();
    for (const [sx, sy, sr] of [
      [-118, -66, 11],
      [90, -82, 7],
      [116, 50, 5],
    ]) {
      g.beginPath();
      g.moveTo(sx, sy - sr);
      g.lineTo(sx, sy + sr);
      g.moveTo(sx - sr, sy);
      g.lineTo(sx + sr, sy);
      g.stroke();
    }
    g.beginPath();
    g.moveTo(-132, 74);
    g.quadraticCurveTo(-108, 54, -84, 74);
    g.quadraticCurveTo(-60, 94, -36, 74);
    g.stroke();
  } else if (motif === "key") {
    g.beginPath();
    g.arc(-58, 0, 38, 0, Math.PI * 2);
    g.stroke();
    g.beginPath();
    g.arc(-58, 0, 13, 0, Math.PI * 2);
    g.stroke();
    g.beginPath();
    g.moveTo(-20, 0);
    g.lineTo(108, 0);
    g.moveTo(76, 0);
    g.lineTo(76, 36);
    g.moveTo(102, 0);
    g.lineTo(102, 26);
    g.stroke();
    g.beginPath();
    g.moveTo(-58, -38);
    g.quadraticCurveTo(-72, -52, -58, -62);
    g.quadraticCurveTo(-44, -52, -58, -38);
    g.stroke();
    g.setLineDash([7, 12]);
    g.beginPath();
    g.moveTo(126, 110);
    g.quadraticCurveTo(176, 44, 142, -18);
    g.stroke();
    g.setLineDash([]);
  }
  g.restore();
}

let decorPromise = null;
let cachedDecor = null;

function loadDecorImage(src) {
  return new Promise((resolve) => {
    if (typeof Image !== "function") {
      resolve(null);
      return;
    }
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img.naturalWidth ? img : null);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function loadLetterDecor() {
  if (cachedDecor) return Promise.resolve(cachedDecor);
  if (!decorPromise) {
    decorPromise = Promise.all([
      loadDecorImage("/assets/cattools/bow-large.png"),
      loadDecorImage("/assets/cattools/paw.webp"),
    ]).then(([bow, paw]) => {
      cachedDecor = { bow, paw };
      return cachedDecor;
    });
  }
  return decorPromise;
}

function drawDecorSprite(g, img, cx, cy, targetW, angleRad, shadowAlpha) {
  if (!img || !img.naturalWidth || !img.naturalHeight) return;
  const targetH = Math.round(targetW * (img.naturalHeight / img.naturalWidth));
  g.save();
  g.translate(cx, cy);
  g.rotate(angleRad);
  g.imageSmoothingEnabled = false;
  g.shadowColor = `rgba(89, 42, 53, ${shadowAlpha})`;
  g.shadowBlur = 8;
  g.shadowOffsetX = 0;
  g.shadowOffsetY = 4;
  g.globalAlpha = 0.96;
  g.drawImage(img, -targetW / 2, -targetH / 2, targetW, targetH);
  g.restore();
}

function drawLetterTexture(preset, decor = cachedDecor) {
  const W = 1024;
  const H = 1280;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d");
  const ink = preset.ink || "#592A35";
  const blue = preset.variant === "blue";
  const memo = preset.variant === "memo";
  const handFamily = '"Lovely Jackie", "Segoe Script", cursive';

  g.fillStyle = preset.paper || "#FFF9E9";
  g.fillRect(0, 0, W, H);

  // Paper grain: tiny translucent dots and directional fibres.
  const rng = mulberry32(9182 + (blue ? 17 : memo ? 31 : 7));
  for (let i = 0; i < 16000; i++) {
    const x = rng() * W;
    const y = rng() * H;
    g.fillStyle = `rgba(80, 62, 42, ${rng() * 0.032})`;
    g.fillRect(x, y, 0.7 + rng() * 1.4, 0.7 + rng() * 1.4);
  }
  g.save();
  for (let i = 0; i < 220; i++) {
    const x = rng() * W;
    const y = rng() * H;
    const len = 8 + rng() * 60;
    g.strokeStyle = `rgba(255, 252, 240, ${0.015 + rng() * 0.04})`;
    g.lineWidth = 0.5 + rng();
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + len, y + (rng() - 0.5) * 2);
    g.stroke();
  }
  g.restore();

  // Warm desk light falloff.
  const vg = g.createRadialGradient(W * 0.36, H * 0.24, W * 0.1, W * 0.5, H * 0.5, W * 0.92);
  vg.addColorStop(0, blue ? "rgba(255,255,255,0.18)" : "rgba(255,255,255,0.26)");
  vg.addColorStop(0.45, "rgba(255,255,255,0)");
  vg.addColorStop(1, blue ? "rgba(44, 55, 78, 0.10)" : "rgba(89, 42, 53, 0.08)");
  g.fillStyle = vg;
  g.fillRect(0, 0, W, H);

  // Soft apricot wash along one edge, so the paper belongs to the room.
  if (preset.wash !== false) {
    const wash = g.createLinearGradient(0, H, W, 0);
    wash.addColorStop(0, "rgba(248, 201, 186, 0.16)");
    wash.addColorStop(0.42, "rgba(248, 201, 186, 0)");
    wash.addColorStop(1, "rgba(184, 117, 121, 0.05)");
    g.fillStyle = wash;
    g.fillRect(0, 0, W, H);
  }

  // Immerse the bow and paw keepsakes directly onto the sheet texture before
  // fold shading and handling marks so they crumple and unfold as one letter.
  if (decor?.bow) {
    drawDecorSprite(g, decor.bow, 148, 124, 162, -0.26, 0.22);
  }
  if (decor?.paw) {
    drawDecorSprite(g, decor.paw, 174, 770, 138, -0.22, 0.18);
  }

  // The two letter folds: a valley line with a thin lit lip above it.
  for (const fy of [H * 0.34, H * 0.67]) {
    const grad = g.createLinearGradient(0, fy - 12, 0, fy + 12);
    grad.addColorStop(0, "rgba(255,255,255,0.28)");
    grad.addColorStop(0.48, "rgba(47,35,22,0.02)");
    grad.addColorStop(0.52, "rgba(44,31,18,0.12)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grad;
    g.fillRect(0, fy - 12, W, 24);
    g.strokeStyle = "rgba(89,42,53,0.09)";
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(0, fy + 1);
    g.lineTo(W, fy + 1);
    g.stroke();
  }

  // A few faint handling marks.
  g.save();
  g.globalCompositeOperation = "multiply";
  for (let i = 0; i < 6; i++) {
    g.fillStyle = `rgba(93, 70, 44, ${0.016 + rng() * 0.022})`;
    g.beginPath();
    g.ellipse(rng() * W, rng() * H, 20 + rng() * 100, 8 + rng() * 40, rng() * Math.PI, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();

  const margin = preset.margin || 92;
  const inner = W - margin * 2;
  g.textBaseline = "alphabetic";
  g.textAlign = "left";

  const dateSize = fitText(
    g,
    preset.date,
    inner * 0.58,
    400,
    preset.dateSize || 34,
    handFamily,
    16
  );
  const dateY = preset.dateY || 122;
  g.fillStyle = preset.dateColor || (memo ? "rgba(255,241,203,0.72)" : "rgba(89,42,53,0.58)");
  setFont(g, 400, dateSize, handFamily);
  g.textAlign = "right";
  g.fillText(preset.date, W - margin, dateY);
  g.textAlign = "left";

  let salSize = preset.salutationSize || 46;
  salSize = fitText(g, preset.salutation, inner, 400, salSize, handFamily, 26);
  g.fillStyle = ink;
  setFont(g, 400, salSize, handFamily);
  g.fillText(preset.salutation, margin, 238);

  // A little hand-ruled line under the greeting.
  if (preset.greetingRule !== false) {
    const ruleY = 260;
    g.strokeStyle = preset.ruleColor || (memo ? "rgba(255,241,203,0.28)" : "rgba(184,117,121,0.32)");
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(margin, ruleY);
    g.quadraticCurveTo(margin + 90, ruleY - 5, margin + 190 + rng() * 60, ruleY + 1);
    g.stroke();
  }

  let bodySize = preset.bodySize || 54;
  let lineHeight = preset.lineHeight || Math.round(bodySize * 1.32);
  const ratio = lineHeight / bodySize;
  setFont(g, 400, bodySize, handFamily);
  let lines = wrapText(g, preset.body, inner);
  const bodyTop = preset.bodyTop || 328;
  const maxBottom = preset.maxBodyBottom || H - 300;
  while (bodyTop + (lines.length - 1) * lineHeight > maxBottom && bodySize > 26) {
    bodySize -= 2;
    lineHeight = Math.round(bodySize * ratio);
    setFont(g, 400, bodySize, handFamily);
    lines = wrapText(g, preset.body, inner);
  }

  g.fillStyle = ink;
  let lastBaseline = bodyTop;
  for (const line of lines) {
    g.fillText(line, margin, lastBaseline);
    lastBaseline += lineHeight;
  }
  lastBaseline -= lineHeight;

  if (memo) {
    // A stamped 404 on the third note, using the same unified letter font.
    g.save();
    g.translate(W * 0.70, H * 0.79);
    g.rotate(-0.12);
    const stampColour = preset.stampColor || "rgba(255, 241, 203, 0.82)";
    g.strokeStyle = stampColour;
    g.lineWidth = 5;
    g.strokeRect(-145, -60, 290, 120);
    g.lineWidth = 2;
    g.strokeRect(-135, -50, 270, 100);
    g.fillStyle = stampColour;
    setFont(g, 400, 68, handFamily);
    g.textAlign = "center";
    g.fillText(preset.stampText || "404", 0, 14);
    setFont(g, 400, 19, handFamily);
    g.fillText(preset.stampSub || "RETURN TO MISO", 0, 42);
    g.restore();
    g.textAlign = "left";
  }

  let sigSize = preset.signatureSize || 54;
  sigSize = fitText(g, preset.signature, inner * 0.72, 400, sigSize, handFamily, 28);
  const sigY = preset.signatureY || (memo ? H - 118 : Math.min(H - 210, Math.max(lastBaseline + lineHeight * 1.15, H * 0.64)));
  g.fillStyle = preset.signatureColor || (memo ? "rgba(255,241,203,0.86)" : "rgba(89,42,53,0.9)");
  setFont(g, 400, sigSize, handFamily);
  g.textAlign = "right";
  g.fillText(preset.signature, W - margin, sigY);
  g.textAlign = "left";

  if (!memo) {
    // Small hand-made mark under the signature.
    g.save();
    g.translate(W - margin - 18, sigY + 36);
    g.rotate(-0.08);
    g.strokeStyle = preset.markColor || "rgba(184,117,121,0.72)";
    g.lineWidth = 3;
    g.beginPath();
    g.arc(0, 0, 14, 0.2, Math.PI * 1.8);
    g.stroke();
    g.beginPath();
    g.moveTo(-4, -11);
    g.lineTo(-14, -6);
    g.stroke();
    g.restore();
  }

  drawMotif(g, preset, W, H);

  return c;
}

export { LETTER_PRESETS, wrapText, drawLetterTexture, loadLetterDecor };
