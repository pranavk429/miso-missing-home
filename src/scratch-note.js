/* ==========================================================================
   scratch-note.js — "scratch off the ink" note for Miso's Missing Home
   --------------------------------------------------------------------------
   A reusable, dependency-free paper note with two stacked canvases:
     • .sn-art  — a hand-drawn fish / moon-and-cushion / key (never erased)
     • .sn-ink  — a charcoal smudge with a faint handwritten word (erased)

   Public API
     const scratch = createScratchNote(container, {
       kind: "fish" | "moon" | "key",
       label, width, height, reducedMotion,
       onProgress(p), onReveal(), onSound(kind, amount)
     });
     scratch.el / .progress / .reset() / .reveal() / .destroy()

   `width` limits the scratch stage (not the whole card); `height` is the
   stage height. Load scratch-note.css and the site fonts (styles.css).

   No third-party runtime requests. Pointer + touch, DPR-aware, responsive.
   ========================================================================== */

const TAU = Math.PI * 2;

const INK = "#592A35";
const INK_SOFT = "#76424D";
const PAPER_DEEP = "#F6E3B8";
const PAPER_WHITE = "#FFF9E9";
const CREAM = "#FFF4D8";
const APRICOT = "#F8C9BA";
const WAX = "#B87579";
const PINK = "#F4A7B9";
const MOSS = "#7E9B6B";

const KINDS = {
  fish: {
    note: "01",
    tag: "a memory",
    word: "kitchen",
    found: "You found a fish.",
    defaultLabel: "Scratch the ink to find what's hidden",
    seed: 17,
  },
  moon: {
    note: "02",
    tag: "a memory",
    word: "warm",
    found: "You found a warm spot.",
    defaultLabel: "Scratch the ink to find what's hidden",
    seed: 29,
  },
  key: {
    note: "03",
    tag: "a memory",
    word: "red",
    found: "You found a key.",
    defaultLabel: "Scratch the ink to find what's hidden",
    seed: 43,
  },
};

const ERASER_SRC = "/assets/cattools/eraser-standing.webp";
const REVEAL_AT = 0.65;
const SAMPLE_W = 64;
const SAMPLE_H = 40;

let scratchUid = 0;

/* --------------------------------------------------------------------------
   Public factory
   -------------------------------------------------------------------------- */

export function createScratchNote(container, opts = {}) {
  if (!container || container.nodeType !== 1) {
    throw new TypeError("createScratchNote(container, opts): container must be an element.");
  }

  const options = opts && typeof opts === "object" ? opts : {};
  const kind = Object.prototype.hasOwnProperty.call(KINDS, options.kind) ? options.kind : "fish";
  const spec = KINDS[kind];
  const label =
    typeof options.label === "string" && options.label.trim()
      ? options.label.trim()
      : spec.defaultLabel;
  const height = clampNumber(options.height, 124, 640, 200);
  const width = options.width == null ? null : clampNumber(options.width, 180, 1400, 340);
  const uid = ++scratchUid;
  const idBase = `sn${uid}`;

  const motionQuery =
    typeof window !== "undefined" && typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-reduced-motion: reduce)")
      : null;

  const state = {
    destroyed: false,
    w: 0,
    h: 0,
    dpr: 1,
    progress: 0,
    found: false,
    cleared: false,
    started: false,
    hasInk: false,
    inkTotal: 1,
    sampleBlocked: false,
    lastSampleAt: 0,
    lastEmitted: -1,
    lastSoundAt: 0,
    drawing: false,
    pointerId: null,
    lastPoint: null,
    activePoint: null,
    isTouch: false,
    reduced: options.reducedMotion === true || Boolean(motionQuery && motionQuery.matches),
    layoutRaf: 0,
    fxRaf: 0,
    fxLastTime: 0,
    particles: [],
  };

  /* ---------- markup ---------- */

  const el = document.createElement("div");
  el.className = "sn-note";
  el.dataset.kind = kind;
  if (state.reduced) el.classList.add("is-reduced");
  el.innerHTML = `
    <span class="sn-tape" aria-hidden="true"></span>
    <div class="sn-card">
      <div class="sn-head">
        <p class="sn-kicker" aria-hidden="true"></p>
        <p class="sn-label" id="${idBase}-label"></p>
      </div>

      <div class="sn-stage" id="${idBase}-stage" aria-hidden="true">
        <div class="sn-art-wrap">
          <canvas class="sn-art" aria-hidden="true"></canvas>
          <div class="sn-fallback-art" aria-hidden="true"></div>
        </div>
        <canvas class="sn-ink" aria-hidden="true"></canvas>
        <canvas class="sn-fx" aria-hidden="true"></canvas>
        <span class="sn-dots" aria-hidden="true"></span>
        <span class="sn-rub" aria-hidden="true">rub here</span>
        <span class="sn-found" aria-hidden="true">found!</span>
        <span class="sn-css-eraser" aria-hidden="true"></span>
        <img class="sn-eraser" src="${ERASER_SRC}" alt="" draggable="false" decoding="async" />
      </div>

      <div class="sn-foot">
        <button class="sn-reveal" type="button" aria-describedby="${idBase}-label">
          Reveal the ink
        </button>
        <span class="sn-stamp" aria-hidden="true">
          <svg viewBox="0 0 40 40" focusable="false" aria-hidden="true">
            <ellipse cx="20" cy="25.5" rx="8.5" ry="7.2" fill="currentColor" opacity=".9"></ellipse>
            <ellipse cx="11.7" cy="17.8" rx="3.4" ry="4.4" fill="currentColor" transform="rotate(-18 11.7 17.8)"></ellipse>
            <ellipse cx="17.3" cy="13.6" rx="3.3" ry="4.3" fill="currentColor" transform="rotate(-6 17.3 13.6)"></ellipse>
            <ellipse cx="23.2" cy="13.6" rx="3.3" ry="4.3" fill="currentColor" transform="rotate(6 23.2 13.6)"></ellipse>
            <ellipse cx="28.6" cy="17.8" rx="3.3" ry="4.3" fill="currentColor" transform="rotate(18 28.6 17.8)"></ellipse>
            <path d="M17.2 24.1c0-1.5 1.2-2.3 2.8-2.3s2.8.8 2.8 2.3c0 1.2-.9 1.8-1.8 2.5-.6.4-1.4.4-2 0-.9-.7-1.8-1.3-1.8-2.5Z" fill="${PAPER_WHITE}"></path>
          </svg>
        </span>
      </div>

      <p class="sn-live sn-sr" id="${idBase}-live" aria-live="polite" aria-atomic="true"></p>
    </div>
  `;

  const stage = el.querySelector(".sn-stage");
  const art = el.querySelector(".sn-art");
  const ink = el.querySelector(".sn-ink");
  const fx = el.querySelector(".sn-fx");
  const fallbackArt = el.querySelector(".sn-fallback-art");
  const eraserEl = el.querySelector(".sn-eraser");
  const revealBtn = el.querySelector(".sn-reveal");
  const liveEl = el.querySelector(".sn-live");
  const labelEl = el.querySelector(".sn-label");
  const kickerEl = el.querySelector(".sn-kicker");

  labelEl.textContent = label;
  kickerEl.textContent = `NOTE ${spec.note} \u00B7 ${spec.tag.toUpperCase()}`;
  fallbackArt.innerHTML = fallbackSvg(kind);

  if (width != null) stage.style.maxWidth = `${width}px`;
  stage.style.height = `${height}px`;

  container.appendChild(el);

  /* ---------- canvas setup ---------- */

  const artCtx = get2D(art);
  const inkCtx = get2D(ink);
  const fxCtx = get2D(fx);
  const sampleCanvas = document.createElement("canvas");
  sampleCanvas.width = SAMPLE_W;
  sampleCanvas.height = SAMPLE_H;
  const sampleCtx = get2D(sampleCanvas, { willReadFrequently: true });

  const canvasWorks = Boolean(artCtx && inkCtx);
  if (!canvasWorks) el.classList.add("is-fallback");

  /* ---------- layout ---------- */

  function layout() {
    state.layoutRaf = 0;
    if (state.destroyed || !canvasWorks) return;

    const rect = stage.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width * 10) / 10);
    const h = Math.max(1, Math.round(rect.height * 10) / 10);
    if (w < 2 || h < 2) return;

    const dpr = Math.min(3, Math.max(1, window.devicePixelRatio || 1));
    const bw = Math.max(1, Math.round(w * dpr));
    const bh = Math.max(1, Math.round(h * dpr));

    if (bw === ink.width && bh === ink.height && state.w === w && state.h === h) return;

    let snapshot = null;
    if (state.hasInk && !state.cleared && state.progress > 0.0005 && ink.width && ink.height) {
      snapshot = document.createElement("canvas");
      snapshot.width = ink.width;
      snapshot.height = ink.height;
      const sctx = get2D(snapshot);
      if (sctx) sctx.drawImage(ink, 0, 0);
      else snapshot = null;
    }

    state.w = w;
    state.h = h;
    state.dpr = dpr;

    for (const canvas of [art, ink, fx]) {
      if (!canvas) continue;
      canvas.width = bw;
      canvas.height = bh;
    }

    artCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    inkCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (fxCtx) fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    inkCtx.globalAlpha = 1;
    inkCtx.globalCompositeOperation = "source-over";
    inkCtx.setLineDash([]);

    drawArtwork(artCtx, w, h, kind, spec.seed);

    inkCtx.clearRect(0, 0, w, h);
    if (state.cleared) {
      state.hasInk = true;
      return;
    }

    if (snapshot) {
      inkCtx.save();
      inkCtx.setTransform(1, 0, 0, 1, 0, 0);
      inkCtx.drawImage(snapshot, 0, 0, bw, bh);
      inkCtx.restore();
      state.hasInk = true;
    } else {
      renderFreshInk();
    }
  }

  function scheduleLayout() {
    if (state.destroyed || state.layoutRaf) return;
    state.layoutRaf = window.requestAnimationFrame(layout);
  }

  function renderFreshInk() {
    if (!canvasWorks || state.destroyed) return;
    const { w, h } = state;
    if (!w || !h) return;

    inkCtx.save();
    inkCtx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
    inkCtx.globalAlpha = 1;
    inkCtx.globalCompositeOperation = "source-over";
    inkCtx.setLineDash([]);
    inkCtx.clearRect(0, 0, w, h);
    paintInkCover(inkCtx, w, h, spec, state.reduced, art);
    inkCtx.restore();

    state.hasInk = true;
    const total = measureInkRaw();
    state.inkTotal = Math.max(1, total);
  }

  /* ---------- progress ---------- */

  function measureInkRaw() {
    if (!sampleCtx || !canvasWorks) {
      state.sampleBlocked = true;
      return 0;
    }
    try {
      sampleCtx.setTransform(1, 0, 0, 1, 0, 0);
      sampleCtx.clearRect(0, 0, SAMPLE_W, SAMPLE_H);
      sampleCtx.imageSmoothingEnabled = true;
      sampleCtx.drawImage(ink, 0, 0, SAMPLE_W, SAMPLE_H);
      const data = sampleCtx.getImageData(0, 0, SAMPLE_W, SAMPLE_H).data;
      let count = 0;
      for (let i = 3; i < data.length; i += 4) {
        if (data[i] > 18) count += 1;
      }
      return count;
    } catch {
      state.sampleBlocked = true;
      return 0;
    }
  }

  function sampleProgress(force = false) {
    if (state.destroyed || !state.hasInk || state.cleared || !canvasWorks) return;
    const now = performance.now();
    if (!force && now - state.lastSampleAt < 85) return;
    state.lastSampleAt = now;

    let p;
    if (state.sampleBlocked) {
      p = Math.min(0.995, state.progress + 0.012);
    } else {
      const remaining = measureInkRaw();
      p = state.inkTotal > 0 ? 1 - remaining / state.inkTotal : 0;
    }
    updateProgress(p);
  }

  function updateProgress(raw) {
    let p = clamp01(raw);
    if (p < state.progress) p = state.progress;
    if (p - state.progress < 0.0005 && p < 1) return;
    state.progress = p;

    if (!state.started && p > 0.004) {
      state.started = true;
      el.classList.add("is-started");
    }

    if (Math.abs(p - state.lastEmitted) >= 0.01 || (p >= 0.999 && state.lastEmitted < 0.999)) {
      state.lastEmitted = p;
      call(options.onProgress, p);
    }

    if (p >= REVEAL_AT && !state.found) markFound(false);
  }

  function markFound(instant) {
    if (state.found) return;
    state.found = true;
    state.started = true;
    el.classList.add("is-found", "is-started");
    liveEl.textContent = spec.found;
    call(options.onSound, kind, instant ? 0.85 : 0.7);
    call(options.onReveal);
  }

  /* ---------- erasing ---------- */

  const CRUMB_COLORS = [PAPER_WHITE, PINK, APRICOT, WAX, INK];

  function startFxLoop() {
    if (state.destroyed || state.reduced || !fxCtx || state.fxRaf) return;
    state.fxLastTime = performance.now();
    state.fxRaf = window.requestAnimationFrame(tickFx);
  }

  function clearFx() {
    state.particles.length = 0;
    if (state.fxRaf) {
      window.cancelAnimationFrame(state.fxRaf);
      state.fxRaf = 0;
    }
    if (fxCtx && state.w && state.h) {
      fxCtx.clearRect(0, 0, state.w, state.h);
    }
  }

  function spawnCrumbs(x, y, radius) {
    if (state.reduced || !fxCtx) return;
    const count = state.isTouch ? 3 : 2;
    for (let i = 0; i < count; i += 1) {
      if (state.particles.length >= 90) state.particles.shift();
      const angle = Math.random() * TAU;
      const dist = Math.random() * radius * 0.55;
      const speed = 22 + Math.random() * 58;
      state.particles.push({
        x: x + Math.cos(angle) * dist,
        y: y + Math.sin(angle) * dist,
        vx: Math.cos(angle) * speed * 0.65,
        vy: Math.sin(angle) * speed * 0.45 - 12 - Math.random() * 20,
        size: 3.5 + Math.random() * 4.5,
        life: 0,
        maxLife: 0.34 + Math.random() * 0.2,
        color: CRUMB_COLORS[Math.floor(Math.random() * CRUMB_COLORS.length)],
        blur: Math.random() > 0.5,
      });
    }
    startFxLoop();
  }

  function tickFx(now) {
    state.fxRaf = 0;
    if (state.destroyed || !fxCtx) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - state.fxLastTime) / 1000));
    state.fxLastTime = now;

    fxCtx.clearRect(0, 0, state.w, state.h);

    const alive = [];
    for (const p of state.particles) {
      p.life += dt;
      if (p.life >= p.maxLife) continue;
      p.vy += 95 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const t = 1 - p.life / p.maxLife;
      fxCtx.save();
      fxCtx.globalAlpha = t * 0.86;
      if (p.blur && "filter" in fxCtx) fxCtx.filter = "blur(1.2px)";
      fxCtx.fillStyle = p.color;
      const s = p.size * (0.65 + 0.35 * t);
      fxCtx.fillRect(Math.round(p.x - s * 0.5), Math.round(p.y - s * 0.5), Math.round(s), Math.round(s));
      fxCtx.restore();
      alive.push(p);
    }
    state.particles = alive;

    if (state.drawing && state.activePoint && state.isTouch) {
      const r = brushRadius();
      const { x, y } = state.activePoint;
      fxCtx.save();
      const halo = fxCtx.createRadialGradient(x, y, r * 0.12, x, y, r * 0.95);
      halo.addColorStop(0, "rgba(255, 249, 233, 0.34)");
      halo.addColorStop(0.55, "rgba(244, 167, 185, 0.22)");
      halo.addColorStop(1, "rgba(244, 167, 185, 0)");
      fxCtx.fillStyle = halo;
      fxCtx.beginPath();
      fxCtx.arc(x, y, r * 0.95, 0, TAU);
      fxCtx.fill();
      fxCtx.restore();
    }

    if (state.particles.length || (state.drawing && state.isTouch)) {
      state.fxRaf = window.requestAnimationFrame(tickFx);
    }
  }

  function brushRadius() {
    if (state.isTouch) return Math.min(44, Math.max(32, state.w * 0.115));
    return Math.min(36, Math.max(27, state.w * 0.09));
  }

  function eraseAt(x, y, radius, spawnFx = true) {
    if (!canvasWorks || !state.hasInk) return;
    inkCtx.save();
    inkCtx.globalCompositeOperation = "destination-out";

    const gradient = inkCtx.createRadialGradient(x, y, radius * 0.06, x, y, radius);
    gradient.addColorStop(0, "rgba(0,0,0,1)");
    gradient.addColorStop(0.54, "rgba(0,0,0,1)");
    gradient.addColorStop(0.78, "rgba(0,0,0,0.78)");
    gradient.addColorStop(0.92, "rgba(0,0,0,0.34)");
    gradient.addColorStop(1, "rgba(0,0,0,0)");

    inkCtx.fillStyle = gradient;
    inkCtx.beginPath();
    inkCtx.arc(x, y, radius, 0, TAU);
    inkCtx.fill();

    // Pixel-grid nibbles along the edge give the stroke a blurred-pixel erase feel.
    const snap = 6;
    for (let i = 0; i < 7; i += 1) {
      const angle = (i / 7) * TAU + (x + y) * 0.05;
      const dist = radius * (0.62 + (i % 3) * 0.16);
      const px = Math.round((x + Math.cos(angle) * dist) / snap) * snap;
      const py = Math.round((y + Math.sin(angle) * dist) / snap) * snap;
      const size = snap + (i % 2) * 3;
      inkCtx.globalAlpha = 0.42 + (i % 3) * 0.16;
      inkCtx.fillStyle = "#000";
      inkCtx.fillRect(px - size * 0.5, py - size * 0.5, size, size);
    }

    inkCtx.restore();
    if (spawnFx) spawnCrumbs(x, y, radius);
  }

  function eraseStroke(from, to, radius) {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const dist = Math.hypot(dx, dy);
    const step = Math.max(3, radius * 0.22);
    const count = Math.min(64, Math.max(1, Math.ceil(dist / step)));
    for (let i = 1; i <= count; i += 1) {
      const t = i / count;
      const spawnFx = i === count || i % 3 === 0;
      eraseAt(from.x + dx * t, from.y + dy * t, radius, spawnFx);
    }
  }

  /* ---------- pointer + touch ---------- */

  function localPoint(event) {
    const rect = stage.getBoundingClientRect();
    return {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
      w: rect.width,
      h: rect.height,
    };
  }

  function insideStage(point) {
    return point.x >= -4 && point.y >= -4 && point.x <= point.w + 4 && point.y <= point.h + 4;
  }

  function placeEraser(x, y) {
    if (state.isTouch || state.destroyed) {
      hideEraser();
      return;
    }
    el.style.setProperty("--sn-x", `${x}px`);
    el.style.setProperty("--sn-y", `${y}px`);
    eraserEl.style.transform =
      `translate3d(${x}px, ${y}px, 0) translate(-2px, -50%) rotate(-14deg)`;
    eraserEl.classList.add("is-on");
    el.classList.add("is-eraser-on");
  }

  function hideEraser() {
    eraserEl.classList.remove("is-on");
    el.classList.remove("is-eraser-on");
  }

  function markTouch(isTouch) {
    if (state.isTouch === isTouch) return;
    state.isTouch = isTouch;
    el.classList.toggle("is-touch", isTouch);
    if (isTouch) hideEraser();
  }

  function onPointerDown(event) {
    if (state.destroyed) return;
    markTouch(event.pointerType === "touch");
    if (event.pointerType === "mouse" && event.button !== 0) return;

    state.drawing = true;
    state.pointerId = event.pointerId;
    try {
      stage.setPointerCapture(event.pointerId);
    } catch {
      /* pointer capture is a nicety, not a requirement */
    }

    const point = localPoint(event);
    state.lastPoint = insideStage(point) ? { x: point.x, y: point.y } : null;
    state.activePoint = state.lastPoint;
    el.classList.add("is-started");
    state.started = true;

    if (state.lastPoint) {
      eraseAt(point.x, point.y, brushRadius());
      placeEraser(point.x, point.y);
      if (state.isTouch) startFxLoop();
    }

    call(options.onSound, kind, 0.12);
    state.lastSoundAt = performance.now();
    event.preventDefault();
  }

  function onPointerMove(event) {
    if (state.destroyed) return;
    const pointerIsTouch = event.pointerType === "touch";
    markTouch(pointerIsTouch);

    const point = localPoint(event);
    const inside = insideStage(point);

    if (inside && !pointerIsTouch) placeEraser(point.x, point.y);
    else if (!state.drawing) hideEraser();

    if (!state.drawing || event.pointerId !== state.pointerId) return;

    if (!inside) {
      state.lastPoint = null;
      state.activePoint = null;
      hideEraser();
      return;
    }

    state.activePoint = { x: point.x, y: point.y };

    if (!state.lastPoint) {
      state.lastPoint = { x: point.x, y: point.y };
      eraseAt(point.x, point.y, brushRadius());
    } else {
      eraseStroke(state.lastPoint, point, brushRadius());
      state.lastPoint = { x: point.x, y: point.y };
    }

    const now = performance.now();
    if (now - state.lastSoundAt > 130) {
      state.lastSoundAt = now;
      call(options.onSound, kind, 0.22);
    }
    sampleProgress(false);
    event.preventDefault();
  }

  function endStroke(event) {
    if (!state.drawing) return;
    if (event && event.pointerId != null && event.pointerId !== state.pointerId) return;
    state.drawing = false;
    if (state.pointerId != null) {
      try {
        stage.releasePointerCapture(state.pointerId);
      } catch {
        /* already released */
      }
    }
    state.pointerId = null;
    state.lastPoint = null;
    state.activePoint = null;
    sampleProgress(true);
    if (state.isTouch) hideEraser();
  }

  function onPointerLeave() {
    hideEraser();
    state.lastPoint = null;
  }

  function onPointerEnter(event) {
    if (state.destroyed || event.pointerType === "touch") return;
    const point = localPoint(event);
    if (insideStage(point)) placeEraser(point.x, point.y);
  }

  function onRevealClick() {
    reveal();
  }

  /* ---------- public actions ---------- */

  function reveal() {
    if (state.destroyed) return;
    state.cleared = true;
    state.progress = 1;
    state.started = true;
    el.classList.add("is-started", "is-found");

    if (canvasWorks) {
      inkCtx.save();
      inkCtx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
      inkCtx.globalAlpha = 1;
      inkCtx.globalCompositeOperation = "source-over";
      inkCtx.clearRect(0, 0, state.w, state.h);
      inkCtx.restore();
    }
    clearFx();

    if (state.lastEmitted < 0.999) {
      state.lastEmitted = 1;
      call(options.onProgress, 1);
    }
    if (!state.found) {
      markFound(true);
    }
  }

  function reset() {
    if (state.destroyed) return;
    const wasFound = state.found;

    endStroke();
    clearFx();
    state.progress = 0;
    state.found = false;
    state.cleared = false;
    state.started = false;
    state.hasInk = false;
    state.sampleBlocked = false;
    state.lastEmitted = 0;
    state.lastSampleAt = 0;
    el.classList.remove("is-found", "is-started");
    liveEl.textContent = wasFound ? "The ink is back." : "";

    if (canvasWorks) {
      if (state.w && state.h) renderFreshInk();
      else scheduleLayout();
    }

    call(options.onProgress, 0);
  }

  function destroy() {
    if (state.destroyed) return;
    state.destroyed = true;
    state.drawing = false;

    if (state.layoutRaf) window.cancelAnimationFrame(state.layoutRaf);
    if (state.fxRaf) window.cancelAnimationFrame(state.fxRaf);

    if (resizeObserver) resizeObserver.disconnect();
    window.removeEventListener("resize", scheduleLayout);
    if (motionQuery) {
      if (typeof motionQuery.removeEventListener === "function") {
        motionQuery.removeEventListener("change", onMotionChange);
      } else if (typeof motionQuery.removeListener === "function") {
        motionQuery.removeListener(onMotionChange);
      }
    }

    stage.removeEventListener("pointerdown", onPointerDown);
    stage.removeEventListener("pointermove", onPointerMove);
    stage.removeEventListener("pointerup", endStroke);
    stage.removeEventListener("pointercancel", endStroke);
    stage.removeEventListener("pointerleave", onPointerLeave);
    stage.removeEventListener("pointerenter", onPointerEnter);
    stage.removeEventListener("lostpointercapture", endStroke);
    revealBtn.removeEventListener("click", onRevealClick);
    eraserEl.removeEventListener("error", onEraserError);

    el.remove();
  }

  /* ---------- wiring ---------- */

  const api = {
    el,
    reset,
    reveal,
    destroy,
    get progress() {
      return state.progress;
    },
  };

  const resizeObserver =
    typeof ResizeObserver === "function"
      ? new ResizeObserver(() => scheduleLayout())
      : null;

  if (resizeObserver) resizeObserver.observe(stage);
  window.addEventListener("resize", scheduleLayout, { passive: true });

  stage.addEventListener("pointerdown", onPointerDown);
  stage.addEventListener("pointermove", onPointerMove);
  stage.addEventListener("pointerup", endStroke);
  stage.addEventListener("pointercancel", endStroke);
  stage.addEventListener("pointerleave", onPointerLeave);
  stage.addEventListener("pointerenter", onPointerEnter);
  stage.addEventListener("lostpointercapture", endStroke);
  revealBtn.addEventListener("click", onRevealClick);

  eraserEl.addEventListener("error", onEraserError);
  if (typeof eraserEl.decode === "function") {
    eraserEl.decode().catch(() => onEraserError());
  }

  const onMotionChange = (event) => {
    const next = Boolean(options.reducedMotion) || event.matches;
    if (next === state.reduced) return;
    state.reduced = next;
    el.classList.toggle("is-reduced", next);
  };

  if (motionQuery) {
    if (typeof motionQuery.addEventListener === "function") {
      motionQuery.addEventListener("change", onMotionChange);
    } else if (typeof motionQuery.addListener === "function") {
      motionQuery.addListener(onMotionChange);
    }
  }

  function onEraserError() {
    el.classList.add("no-eraser-image");
  }

  // First paint, then a measured pass. A rAF keeps ResizeObserver callbacks
  // from turning into a synchronous layout loop.
  layout();
  scheduleLayout();

  if (document.fonts && document.fonts.ready && typeof document.fonts.ready.then === "function") {
    document.fonts.ready
      .then(() => {
        if (state.destroyed || !canvasWorks || !state.w || !state.h) return;
        drawArtwork(artCtx, state.w, state.h, kind, spec.seed);
        if (!state.cleared && state.progress < 0.005) {
          renderFreshInk();
          state.progress = 0;
          state.lastEmitted = 0;
        }
      })
      .catch(() => {});
  }

  return api;
}

/* --------------------------------------------------------------------------
   Small helpers
   -------------------------------------------------------------------------- */

function call(fn, ...args) {
  if (typeof fn === "function") fn(...args);
}

function get2D(canvas, options) {
  try {
    return options ? canvas.getContext("2d", options) : canvas.getContext("2d");
  } catch {
    return null;
  }
}

function clamp01(value) {
  return Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
}

function clampNumber(value, min, max, fallback) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pathRoundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

function fillEllipse(ctx, x, y, rx, ry, fillStyle) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
  ctx.fillStyle = fillStyle;
  ctx.fill();
}

function strokeEllipse(ctx, x, y, rx, ry, strokeStyle, lineWidth) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
  ctx.strokeStyle = strokeStyle;
  ctx.lineWidth = lineWidth;
  ctx.stroke();
}

function drawHeartPath(ctx, x, y, size) {
  ctx.beginPath();
  ctx.moveTo(x, y + size * 0.36);
  ctx.bezierCurveTo(
    x - size * 0.7,
    y - size * 0.16,
    x - size * 0.48,
    y - size * 0.78,
    x,
    y - size * 0.42,
  );
  ctx.bezierCurveTo(
    x + size * 0.48,
    y - size * 0.78,
    x + size * 0.7,
    y - size * 0.16,
    x,
    y + size * 0.36,
  );
  ctx.closePath();
}

function drawSparkle(ctx, x, y, r, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.quadraticCurveTo(0, 0, r, 0);
  ctx.quadraticCurveTo(0, 0, 0, r);
  ctx.quadraticCurveTo(0, 0, -r, 0);
  ctx.quadraticCurveTo(0, 0, 0, -r);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function drawPaw(ctx, x, y, size, color, rotation = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, size * 0.32, size * 0.62, size * 0.5, 0, 0, TAU);
  ctx.fill();
  const toes = [
    [-0.62, -0.24, -0.3],
    [-0.22, -0.48, -0.12],
    [0.22, -0.48, 0.12],
    [0.62, -0.24, 0.3],
  ];
  for (const [tx, ty, rot] of toes) {
    ctx.beginPath();
    ctx.ellipse(tx * size, ty * size, size * 0.24, size * 0.31, rot, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

/* --------------------------------------------------------------------------
   The illustration (360 × 210 design space, scaled to any stage)
   -------------------------------------------------------------------------- */

function drawArtwork(ctx, w, h, kind, seed) {
  const scale = Math.min(w / 360, h / 210);
  const offsetX = (w - 360 * scale) / 2;
  const offsetY = (h - 210 * scale) / 2;

  ctx.save();
  ctx.translate(offsetX, offsetY);
  ctx.scale(scale, scale);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  drawArtBackdrop(ctx, kind, seed);

  if (kind === "moon") drawMoonArt(ctx, seed);
  else if (kind === "key") drawKeyArt(ctx, seed);
  else drawFishArt(ctx, seed);

  ctx.restore();
}

function drawArtBackdrop(ctx, kind, seed) {
  const rng = mulberry32(seed);

  const wash = ctx.createRadialGradient(180, 104, 8, 180, 104, 190);
  wash.addColorStop(0, "rgba(248,201,186,0.42)");
  wash.addColorStop(0.45, "rgba(255,244,216,0.62)");
  wash.addColorStop(0.78, "rgba(255,241,203,0.24)");
  wash.addColorStop(1, "rgba(255,241,203,0)");
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, 360, 210);

  ctx.save();
  ctx.strokeStyle = "rgba(89,42,53,0.16)";
  ctx.lineWidth = 1.3;
  ctx.setLineDash([1.5, 7]);
  ctx.beginPath();
  ctx.ellipse(180, 108, 147, 88, -0.015, 0, TAU);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // Tiny paper fibres and flecks.
  for (let i = 0; i < 72; i += 1) {
    const x = 18 + rng() * 324;
    const y = 12 + rng() * 186;
    const r = 0.4 + rng() * 1.25;
    ctx.fillStyle =
      rng() > 0.55 ? "rgba(89,42,53,0.10)" : "rgba(255,255,255,0.55)";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  }

  drawSparkle(ctx, 58, 48, 5.5, "rgba(184,117,121,0.45)");
  drawSparkle(ctx, 305, 48, 4, "rgba(89,42,53,0.22)");
  drawSparkle(ctx, 74, 160, 3.4, "rgba(89,42,53,0.18)");
  drawPaw(ctx, 57, 177, 7, "rgba(89,42,53,0.14)", -0.35);
  drawPaw(ctx, 312, 168, 5.5, "rgba(89,42,53,0.1)", 0.3);

  if (kind === "moon") {
    drawSparkle(ctx, 292, 74, 5, "rgba(184,117,121,0.38)");
  }
}

/* ---- fish --------------------------------------------------------------- */

function drawFishArt(ctx, seed) {
  const rng = mulberry32(seed + 5);

  fillEllipse(ctx, 186, 172, 103, 11, "rgba(89,42,53,0.10)");

  // Scalloped doily / plate.
  for (let a = 0; a < TAU; a += TAU / 26) {
    const px = 182 + Math.cos(a) * 108;
    const py = 119 + Math.sin(a) * 59;
    ctx.beginPath();
    ctx.arc(px, py, 6, 0, TAU);
    ctx.fillStyle = "rgba(248,201,186,0.7)";
    ctx.fill();
  }

  const plateGradient = ctx.createLinearGradient(0, 66, 0, 166);
  plateGradient.addColorStop(0, "rgba(255,249,233,0.96)");
  plateGradient.addColorStop(1, "rgba(255,241,203,0.86)");
  fillEllipse(ctx, 182, 118, 108, 58, plateGradient);
  strokeEllipse(ctx, 182, 118, 108, 58, "rgba(89,42,53,0.22)", 1.4);

  ctx.save();
  ctx.strokeStyle = "rgba(184,117,121,0.46)";
  ctx.lineWidth = 1.3;
  ctx.setLineDash([1.5, 5.5]);
  ctx.beginPath();
  ctx.ellipse(182, 118, 94, 48, 0, 0, TAU);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // One tiny plant accent.
  ctx.save();
  ctx.strokeStyle = MOSS;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(293, 153);
  ctx.quadraticCurveTo(290, 139, 296, 127);
  ctx.stroke();
  const leaves = [
    [287, 143, -0.6],
    [301, 137, 0.55],
    [292, 132, -0.2],
  ];
  for (const [lx, ly, rot] of leaves) {
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.ellipse(0, 0, 7.5, 3.4, 0, 0, TAU);
    ctx.fillStyle = MOSS;
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  // Tail.
  ctx.beginPath();
  ctx.moveTo(228, 87);
  ctx.quadraticCurveTo(262, 65, 297, 62);
  ctx.quadraticCurveTo(289, 89, 263, 104);
  ctx.quadraticCurveTo(291, 118, 298, 148);
  ctx.quadraticCurveTo(261, 142, 224, 122);
  ctx.closePath();
  const tailGradient = ctx.createLinearGradient(230, 70, 296, 140);
  tailGradient.addColorStop(0, PINK);
  tailGradient.addColorStop(1, APRICOT);
  ctx.fillStyle = tailGradient;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.save();
  ctx.strokeStyle = "rgba(89,42,53,0.32)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(236, 94);
  ctx.quadraticCurveTo(254, 98, 266, 105);
  ctx.moveTo(236, 114);
  ctx.quadraticCurveTo(255, 112, 271, 111);
  ctx.stroke();
  ctx.restore();

  // Top fin.
  ctx.beginPath();
  ctx.moveTo(144, 70);
  ctx.quadraticCurveTo(168, 38, 197, 57);
  ctx.quadraticCurveTo(181, 63, 178, 73);
  ctx.closePath();
  ctx.fillStyle = WAX;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.4;
  ctx.stroke();
  ctx.save();
  ctx.strokeStyle = "rgba(255,244,216,0.5)";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(158, 64);
  ctx.quadraticCurveTo(172, 49, 187, 55);
  ctx.stroke();
  ctx.restore();

  // Body.
  const bodyPath = () => {
    ctx.beginPath();
    ctx.ellipse(172, 108, 72, 46, -0.035, 0, TAU);
  };
  const bodyGradient = ctx.createLinearGradient(100, 72, 236, 148);
  bodyGradient.addColorStop(0, "#F9D0C0");
  bodyGradient.addColorStop(0.55, "#F6C1B0");
  bodyGradient.addColorStop(1, "#EFA999");

  bodyPath();
  ctx.fillStyle = bodyGradient;
  ctx.fill();

  ctx.save();
  bodyPath();
  ctx.clip();
  fillEllipse(ctx, 184, 127, 55, 24, "rgba(255,244,216,0.68)");
  ctx.strokeStyle = "rgba(89,42,53,0.25)";
  ctx.lineWidth = 1.8;
  for (let i = 0; i < 4; i += 1) {
    const sx = 180 + i * 16;
    const sy = 96 + (i % 2) * 7;
    ctx.beginPath();
    ctx.arc(sx, sy, 12, -1.05, 1.15);
    ctx.stroke();
  }
  // A soft top highlight.
  const shine = ctx.createLinearGradient(0, 65, 0, 100);
  shine.addColorStop(0, "rgba(255,255,255,0.42)");
  shine.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = shine;
  ctx.beginPath();
  ctx.ellipse(171, 76, 52, 15, -0.03, 0, TAU);
  ctx.fill();
  ctx.restore();

  bodyPath();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4.4;
  ctx.stroke();

  // Side fin, set back toward the belly so it reads as a fin.
  ctx.save();
  ctx.translate(181, 130);
  ctx.rotate(0.86);
  ctx.beginPath();
  ctx.ellipse(0, 0, 23, 8.5, 0, 0, TAU);
  ctx.fillStyle = "#F4A7B9";
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.strokeStyle = "rgba(89,42,53,0.34)";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-13, -1);
  ctx.quadraticCurveTo(0, 4, 13, 0);
  ctx.moveTo(-7, -4);
  ctx.quadraticCurveTo(1, 1, 8, -3);
  ctx.stroke();
  ctx.restore();

  // Gill.
  ctx.save();
  ctx.strokeStyle = "rgba(89,42,53,0.32)";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(154, 79);
  ctx.quadraticCurveTo(147, 99, 152, 120);
  ctx.stroke();
  ctx.restore();

  // Face.
  fillEllipse(ctx, 143, 93, 8.2, 8.8, INK);
  fillEllipse(ctx, 140.2, 90, 2.7, 2.9, PAPER_WHITE);
  fillEllipse(ctx, 145.5, 96, 1.1, 1.1, "rgba(255,244,216,0.75)");

  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(135.5, 84.5);
  ctx.quadraticCurveTo(134, 80, 131.5, 79);
  ctx.moveTo(141.8, 82.8);
  ctx.quadraticCurveTo(141.4, 78.5, 139.3, 76.8);
  ctx.stroke();
  ctx.restore();

  fillEllipse(ctx, 129, 108, 9, 5.4, "rgba(244,167,185,0.78)");
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.moveTo(116, 103.5);
  ctx.quadraticCurveTo(120, 108.5, 125, 104.5);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(120.5, 107, 3.2, 2.4, 0.2, 0, TAU);
  ctx.fillStyle = "rgba(89,42,53,0.75)";
  ctx.fill();
  ctx.restore();

  // A tiny heart and two bubbles.
  drawHeartPath(ctx, 252, 58, 17);
  ctx.fillStyle = PINK;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  ctx.stroke();

  const bubbles = [
    [83, 79, 5.2],
    [68, 61, 3.8],
    [80, 45, 2.6],
  ];
  for (const [bx, by, br] of bubbles) {
    fillEllipse(ctx, bx, by, br, br, "rgba(255,249,233,0.62)");
    strokeEllipse(ctx, bx, by, br, br, "rgba(89,42,53,0.34)", 1.6);
  }

  for (let i = 0; i < 5; i += 1) {
    const x = 112 + rng() * 130;
    const y = 54 + rng() * 26;
    drawSparkle(ctx, x, y, 1.4 + rng() * 1.4, "rgba(255,249,233,0.9)");
  }
}

/* ---- moon + cushion ------------------------------------------------------ */

function drawMoonArt(ctx, seed) {
  const rng = mulberry32(seed + 5);

  fillEllipse(ctx, 188, 181, 112, 10, "rgba(89,42,53,0.09)");

  // A few sleepy stars.
  drawSparkle(ctx, 67, 67, 5.5, "rgba(184,117,121,0.6)");
  drawSparkle(ctx, 289, 104, 4.6, "rgba(89,42,53,0.25)");
  drawSparkle(ctx, 99, 150, 3.2, "rgba(184,117,121,0.46)");

  // Crescent.
  const cx = 159;
  const cy = 89;
  const R = 51;
  const dx = R * 0.56;
  const r = R * 0.82;
  const a = (dx * dx + R * R - r * r) / (2 * dx);
  const hh = Math.sqrt(R * R - a * a);
  const tipX = cx + a;
  const outerStart = Math.atan2(-hh, a);
  const outerEnd = Math.atan2(hh, a);
  const innerCx = cx + dx;
  const innerStart = Math.atan2(hh, tipX - innerCx);
  const innerEnd = TAU - innerStart;

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, R, outerStart, outerEnd, true);
  ctx.arc(innerCx, cy, r, innerStart, innerEnd, false);
  ctx.closePath();
  ctx.shadowColor = "rgba(248,201,186,0.55)";
  ctx.shadowBlur = 22;
  const moonGradient = ctx.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
  moonGradient.addColorStop(0, "#FBDCCF");
  moonGradient.addColorStop(0.54, APRICOT);
  moonGradient.addColorStop(1, "#EFA997");
  ctx.fillStyle = moonGradient;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4.2;
  ctx.stroke();
  ctx.restore();

  // A little cloud in the open notch, so it reads as sky, not a full moon.
  ctx.save();
  ctx.fillStyle = "rgba(255,249,233,0.88)";
  ctx.strokeStyle = "rgba(89,42,53,0.26)";
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.ellipse(188, 108, 20, 8.5, -0.06, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(204, 104, 13, 7, 0.1, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(174, 112, 11, 6, -0.12, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Sleepy face, tucked into the thick side of the crescent.
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.3;
  ctx.beginPath();
  ctx.moveTo(126, 89);
  ctx.quadraticCurveTo(130.5, 94, 135, 88.6);
  ctx.moveTo(141, 86);
  ctx.quadraticCurveTo(145.5, 91, 150, 85.8);
  ctx.stroke();

  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(127.5, 84.5);
  ctx.quadraticCurveTo(126.8, 81.6, 125, 80.5);
  ctx.moveTo(142.5, 81.7);
  ctx.quadraticCurveTo(141.8, 78.8, 140, 77.7);
  ctx.stroke();

  fillEllipse(ctx, 128, 100, 7.8, 4.8, "rgba(244,167,185,0.7)");

  ctx.strokeStyle = "rgba(89,42,53,0.75)";
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(137, 99);
  ctx.quadraticCurveTo(141, 102, 145, 98.7);
  ctx.stroke();
  ctx.restore();

  // Nightcap on the top tip.
  ctx.save();
  ctx.translate(188, 52);
  ctx.rotate(0.08);
  ctx.beginPath();
  ctx.moveTo(-15, 9);
  ctx.quadraticCurveTo(-6, -10, 20, -10);
  ctx.quadraticCurveTo(33, -10, 35, -3);
  ctx.quadraticCurveTo(21, 2, 8, 13);
  ctx.closePath();
  ctx.fillStyle = PINK;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(-5, 10, 15.5, 5, -0.16, 0, TAU);
  ctx.fillStyle = CREAM;
  ctx.fill();
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(38, -2, 7, 0, TAU);
  ctx.fillStyle = WAX;
  ctx.fill();
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.restore();

  // Cushion in front of the moon.
  ctx.save();
  ctx.translate(184, 157);
  ctx.rotate(-0.025);

  ctx.beginPath();
  ctx.moveTo(-104, 1);
  ctx.bezierCurveTo(-104, -22, -82, -34, -42, -36);
  ctx.bezierCurveTo(-8, -38, 32, -37, 61, -33);
  ctx.bezierCurveTo(94, -29, 105, -17, 104, 3);
  ctx.bezierCurveTo(101, 23, 71, 29, 20, 29);
  ctx.bezierCurveTo(-30, 29, -75, 25, -96, 15);
  ctx.bezierCurveTo(-104, 11, -106, 7, -104, 1);
  ctx.closePath();
  const cushionGradient = ctx.createLinearGradient(0, -36, 0, 30);
  cushionGradient.addColorStop(0, "#C9878C");
  cushionGradient.addColorStop(1, WAX);
  ctx.fillStyle = cushionGradient;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.8;
  ctx.stroke();

  // Cushion top panel.
  ctx.beginPath();
  ctx.ellipse(0, -21, 92, 18, 0, 0, TAU);
  const topGradient = ctx.createLinearGradient(0, -37, 0, -4);
  topGradient.addColorStop(0, "#FBD8CC");
  topGradient.addColorStop(1, APRICOT);
  ctx.fillStyle = topGradient;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.stroke();

  // Seam stitches.
  ctx.save();
  ctx.strokeStyle = "rgba(255,244,216,0.75)";
  ctx.lineWidth = 1.8;
  ctx.setLineDash([3, 5]);
  ctx.beginPath();
  ctx.moveTo(-74, 4);
  ctx.quadraticCurveTo(0, 13, 76, 3);
  ctx.stroke();
  ctx.restore();

  // Center button + tufts.
  ctx.beginPath();
  ctx.arc(0, -12, 6.8, 0, TAU);
  ctx.fillStyle = CREAM;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.strokeStyle = "rgba(89,42,53,0.55)";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-2.6, -12);
  ctx.lineTo(2.6, -12);
  ctx.moveTo(0, -14.6);
  ctx.lineTo(0, -9.4);
  ctx.stroke();

  for (const [tx, ty, tr] of [
    [-100, -8, 4.2],
    [100, -7, 4.2],
    [-88, 13, 3.2],
    [89, 14, 3.2],
  ]) {
    ctx.beginPath();
    ctx.arc(tx, ty, tr, 0, TAU);
    ctx.fillStyle = WAX;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.stroke();
  }
  ctx.restore();

  // Little stars inside the crescent's open sky, so the negative space
  // reads as sky rather than a second full moon.
  drawSparkle(ctx, 187, 77, 3.6, "rgba(184,117,121,0.5)");
  drawSparkle(ctx, 207, 98, 2.5, "rgba(89,42,53,0.22)");
  drawSparkle(ctx, 180, 111, 2.1, "rgba(184,117,121,0.38)");

  // Zzz.
  ctx.save();
  ctx.fillStyle = "rgba(89,42,53,0.55)";
  ctx.font = '400 23px "Lovely Jackie", "Segoe Script", cursive';
  ctx.fillText("z", 229, 80);
  ctx.font = '400 17px "Lovely Jackie", "Segoe Script", cursive';
  ctx.fillText("z", 244, 65);
  ctx.font = '400 12px "Lovely Jackie", "Segoe Script", cursive';
  ctx.fillText("z", 256, 53);
  ctx.restore();

  for (let i = 0; i < 4; i += 1) {
    drawSparkle(
      ctx,
      118 + rng() * 150,
      36 + rng() * 26,
      1.2 + rng() * 1.6,
      "rgba(255,249,233,0.95)",
    );
  }
}

/* ---- key ---------------------------------------------------------------- */

function drawKeyArt(ctx, seed) {
  const rng = mulberry32(seed + 5);

  fillEllipse(ctx, 186, 181, 86, 8, "rgba(89,42,53,0.08)");

  // A ghost of the little door the key belongs to.
  ctx.save();
  ctx.globalAlpha = 0.18;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  ctx.setLineDash([4, 6]);
  ctx.beginPath();
  ctx.moveTo(62, 170);
  ctx.lineTo(62, 105);
  ctx.quadraticCurveTo(62, 65, 98, 65);
  ctx.quadraticCurveTo(134, 65, 134, 105);
  ctx.lineTo(134, 170);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.arc(98, 119, 5.5, 0, TAU);
  ctx.moveTo(98, 124);
  ctx.lineTo(98, 135);
  ctx.stroke();
  ctx.restore();

  // Dashed trail.
  ctx.save();
  ctx.strokeStyle = "rgba(184,117,121,0.48)";
  ctx.lineWidth = 1.7;
  ctx.setLineDash([2, 7]);
  ctx.beginPath();
  ctx.moveTo(99, 150);
  ctx.bezierCurveTo(120, 176, 200, 187, 286, 150);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // Ribbon tails, drawn behind the key.
  ctx.save();
  ctx.translate(186, 106);
  ctx.rotate(-0.4);
  ctx.beginPath();
  ctx.moveTo(-58, -13);
  ctx.bezierCurveTo(-84, -20, -105, -38, -115, -59);
  ctx.lineTo(-97, -54);
  ctx.lineTo(-95, -72);
  ctx.bezierCurveTo(-78, -46, -64, -30, -47, -22);
  ctx.closePath();
  ctx.fillStyle = PINK;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-61, 12);
  ctx.bezierCurveTo(-88, 5, -106, 12, -119, 25);
  ctx.lineTo(-103, 28);
  ctx.lineTo(-108, 45);
  ctx.bezierCurveTo(-87, 30, -72, 24, -51, 20);
  ctx.closePath();
  ctx.fillStyle = "#F6B9AD";
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.stroke();

  // Key shaft.
  pathRoundRect(ctx, -26, -8, 96, 16, 8);
  const shaftGradient = ctx.createLinearGradient(0, -8, 0, 8);
  shaftGradient.addColorStop(0, "#FFF9E9");
  shaftGradient.addColorStop(0.52, CREAM);
  shaftGradient.addColorStop(1, "#F3D5A9");
  ctx.fillStyle = shaftGradient;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.stroke();

  // Teeth.
  pathRoundRect(ctx, 48, 5, 12, 21, 3.5);
  ctx.fillStyle = APRICOT;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.2;
  ctx.stroke();

  pathRoundRect(ctx, 65, 5, 16, 31, 4);
  ctx.fillStyle = APRICOT;
  ctx.fill();
  ctx.stroke();

  // Collar.
  pathRoundRect(ctx, -40, -12, 16, 24, 4.5);
  ctx.fillStyle = CREAM;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-34, -7);
  ctx.lineTo(-34, 7);
  ctx.strokeStyle = "rgba(89,42,53,0.4)";
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Heart bow.
  drawHeartPath(ctx, -67, -2, 52);
  const bowGradient = ctx.createLinearGradient(-90, -25, -44, 18);
  bowGradient.addColorStop(0, "#C9878C");
  bowGradient.addColorStop(1, WAX);
  ctx.fillStyle = bowGradient;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4.2;
  ctx.stroke();

  // Bow hole + a small shine.
  ctx.beginPath();
  ctx.arc(-67, -2, 9, 0, TAU);
  ctx.fillStyle = PAPER_WHITE;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.save();
  ctx.strokeStyle = "rgba(255,249,233,0.72)";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-83, -23);
  ctx.quadraticCurveTo(-74, -27, -67, -22);
  ctx.stroke();
  ctx.restore();

  // Shaft highlight + a tiny engraved heart.
  ctx.save();
  ctx.strokeStyle = "rgba(255,255,255,0.62)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-20, -3.5);
  ctx.lineTo(54, -3.5);
  ctx.stroke();
  ctx.restore();

  drawHeartPath(ctx, 13, 0, 10);
  ctx.fillStyle = "rgba(184,117,121,0.65)";
  ctx.fill();

  ctx.restore();

  // A little paper tag on a string, hung below the key teeth.
  ctx.save();
  ctx.strokeStyle = "rgba(89,42,53,0.55)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(268, 111);
  ctx.quadraticCurveTo(280, 115, 289, 124);
  ctx.stroke();

  ctx.translate(305, 140);
  ctx.rotate(0.14);
  pathRoundRect(ctx, -26, -18, 52, 36, 4);
  ctx.fillStyle = PAPER_WHITE;
  ctx.fill();
  ctx.strokeStyle = WAX;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(-16, -8, 2.8, 0, TAU);
  ctx.fillStyle = PAPER_DEEP;
  ctx.fill();
  ctx.strokeStyle = "rgba(89,42,53,0.5)";
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(1, 10);
  ctx.bezierCurveTo(-7, 3, -5, -5, 1, 0);
  ctx.bezierCurveTo(7, -5, 9, 3, 1, 10);
  ctx.fillStyle = WAX;
  ctx.fill();
  ctx.restore();

  drawSparkle(ctx, 257, 48, 6, "rgba(184,117,121,0.6)");
  drawSparkle(ctx, 101, 54, 4, "rgba(89,42,53,0.22)");
  drawSparkle(ctx, 302, 126, 3.2, "rgba(184,117,121,0.4)");

  for (let i = 0; i < 5; i += 1) {
    drawSparkle(
      ctx,
      140 + rng() * 150,
      35 + rng() * 30,
      1.2 + rng() * 1.3,
      "rgba(255,249,233,0.9)",
    );
  }
}

/* --------------------------------------------------------------------------
   The blurred pixelated ink cover
   -------------------------------------------------------------------------- */

function paintInkCover(ctx, w, h, spec, reduced, artCanvas) {
  const rng = mulberry32(spec.seed + 101);
  const cx = w * 0.5;
  const cy = h * 0.5;
  const canFilter = "filter" in ctx;

  ctx.save();
  pathRoundRect(ctx, 0, 0, w, h, 18);
  ctx.clip();

  // 1. Pixelated & blurred mosaic of the hidden illustration underneath so
  //    soft warm tones shimmer through without spoiling the drawing.
  if (artCanvas && artCanvas.width && artCanvas.height) {
    const cols = Math.max(14, Math.round(w / 14));
    const rows = Math.max(9, Math.round(h / 14));
    const pix = document.createElement("canvas");
    pix.width = cols;
    pix.height = rows;
    const pixCtx = get2D(pix);
    const mosaic = document.createElement("canvas");
    mosaic.width = Math.max(1, Math.round(w));
    mosaic.height = Math.max(1, Math.round(h));
    const mosaicCtx = get2D(mosaic);

    if (pixCtx && mosaicCtx) {
      pixCtx.drawImage(artCanvas, 0, 0, cols, rows);
      mosaicCtx.imageSmoothingEnabled = false;
      mosaicCtx.drawImage(pix, 0, 0, mosaic.width, mosaic.height);

      ctx.save();
      if (canFilter) ctx.filter = "blur(9px)";
      ctx.globalAlpha = 0.9;
      ctx.drawImage(mosaic, 0, 0, w, h);
      ctx.restore();
    }
  }

  // 2. Warm frosted berry-ink mist veil (hides the secret cleanly until rubbed).
  const veil = ctx.createRadialGradient(
    cx - w * 0.14,
    cy - h * 0.18,
    w * 0.06,
    cx,
    cy,
    Math.max(w, h) * 0.72,
  );
  veil.addColorStop(0, "rgba(116, 56, 72, 0.87)");
  veil.addColorStop(0.55, "rgba(89, 42, 53, 0.92)");
  veil.addColorStop(1, "rgba(63, 28, 37, 0.94)");
  ctx.fillStyle = veil;
  ctx.fillRect(0, 0, w, h);

  // 3. Soft blurred pixel clusters for a frosted, tactile erase-me feel.
  const clusterCount = reduced ? 16 : 30;
  ctx.save();
  if (canFilter) ctx.filter = "blur(5px)";
  for (let i = 0; i < clusterCount; i += 1) {
    const bx = rng() * w;
    const by = rng() * h;
    const bw = 16 + rng() * 30;
    const bh = 14 + rng() * 26;
    const roll = rng();
    if (roll > 0.72) ctx.fillStyle = "rgba(244, 167, 185, 0.2)";
    else if (roll > 0.48) ctx.fillStyle = "rgba(248, 201, 186, 0.16)";
    else if (roll > 0.28) ctx.fillStyle = "rgba(255, 241, 203, 0.1)";
    else ctx.fillStyle = "rgba(44, 18, 26, 0.28)";
    ctx.fillRect(bx - bw * 0.5, by - bh * 0.5, bw, bh);
  }
  ctx.restore();

  // 4. Crisp-yet-soft pixel-art mosaic weave across the entire veil.
  const cell = Math.max(9, Math.min(12, Math.round(w / 28)));
  for (let gy = 0; gy < h; gy += cell) {
    for (let gx = 0; gx < w; gx += cell) {
      const n = rng();
      if (n > 0.86) ctx.fillStyle = "rgba(255, 244, 216, 0.11)";
      else if (n > 0.68) ctx.fillStyle = "rgba(244, 167, 185, 0.13)";
      else if (n > 0.44) ctx.fillStyle = "rgba(184, 117, 121, 0.14)";
      else if (n < 0.24) ctx.fillStyle = "rgba(38, 16, 23, 0.24)";
      else continue;
      ctx.fillRect(gx, gy, cell - 1, cell - 1);
    }
  }

  // 5. Fine pixel shimmer specks.
  for (let i = 0; i < 160; i += 1) {
    const x = Math.floor((rng() * w) / 2) * 2;
    const y = Math.floor((rng() * h) / 2) * 2;
    const size = rng() > 0.65 ? 3 : 2;
    ctx.fillStyle = rng() > 0.5 ? "rgba(255, 244, 216, 0.16)" : "rgba(244, 167, 185, 0.15)";
    ctx.fillRect(x, y, size, size);
  }

  // 6. Softly blurred clue word nestled inside the pixel mist.
  const wordSize = Math.max(30, Math.min(w * 0.15, 54));
  ctx.save();
  ctx.translate(cx, cy + wordSize * 0.06);
  ctx.rotate(-0.06);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `400 ${wordSize}px "Lovely Jackie", "Segoe Script", cursive`;
  if (canFilter) ctx.filter = "blur(1.8px)";
  ctx.fillStyle = "rgba(255, 244, 216, 0.46)";
  ctx.fillText(spec.word, 0, 0);
  if (canFilter) ctx.filter = "blur(0.6px)";
  ctx.fillStyle = "rgba(248, 201, 186, 0.24)";
  ctx.fillText(spec.word, 1.5, 1.5);
  ctx.restore();

  if (!reduced) {
    drawPaw(ctx, w * 0.82, h * 0.76, Math.min(13, h * 0.06), "rgba(255,241,203,0.08)", 0.2);
  }

  ctx.restore();
}

/* --------------------------------------------------------------------------
   SVG fallback (only shown if a 2D context is unavailable)
   -------------------------------------------------------------------------- */

function fallbackSvg(kind) {
  const frame = `
    <ellipse cx="180" cy="108" rx="142" ry="82" fill="#FFF4D8" opacity=".7"/>
    <ellipse cx="180" cy="112" rx="127" ry="70" fill="#FFF9E9" stroke="#B87579" stroke-width="1.4" stroke-dasharray="2 6" opacity=".9"/>`;

  if (kind === "moon") {
    return `<svg viewBox="0 0 360 210" role="presentation" focusable="false">
      ${frame}
      <circle cx="163" cy="87" r="52" fill="#FFF4D8" stroke="#592A35" stroke-width="4"/>
      <circle cx="190" cy="81" r="43" fill="#FFF9E9"/>
      <path d="M139 87q5 6 10 0M154 83q5 6 10 0" fill="none" stroke="#592A35" stroke-width="2.4" stroke-linecap="round"/>
      <ellipse cx="137" cy="99" rx="8" ry="5" fill="#F4A7B9" opacity=".7"/>
      <path d="M146 99q4 3 8 0" fill="none" stroke="#592A35" stroke-width="1.8" stroke-linecap="round"/>
      <rect x="82" y="125" width="198" height="52" rx="22" fill="#B87579" stroke="#592A35" stroke-width="3.6"/>
      <ellipse cx="181" cy="126" rx="90" ry="17" fill="#F8C9BA" stroke="#592A35" stroke-width="3"/>
      <path d="M108 144q73 10 146 0" fill="none" stroke="#FFF4D8" stroke-width="2" stroke-dasharray="3 5"/>
      <circle cx="181" cy="138" r="6" fill="#FFF4D8" stroke="#592A35" stroke-width="2"/>
      <path d="M232 76q10-4 6-14" fill="none" stroke="#F4A7B9" stroke-width="14" stroke-linecap="round"/>
      <circle cx="240" cy="61" r="6" fill="#B87579" stroke="#592A35" stroke-width="2"/>
      <text x="252" y="82" font-family="Lovely Jackie, cursive" font-size="22" fill="#592A35" opacity=".6">z</text>
    </svg>`;
  }

  if (kind === "key") {
    return `<svg viewBox="0 0 360 210" role="presentation" focusable="false">
      ${frame}
      <g transform="translate(180 108) rotate(-24)">
        <rect x="-24" y="-8" width="96" height="16" rx="8" fill="#FFF4D8" stroke="#592A35" stroke-width="4"/>
        <rect x="50" y="5" width="12" height="21" rx="3" fill="#F8C9BA" stroke="#592A35" stroke-width="3"/>
        <rect x="68" y="5" width="16" height="31" rx="4" fill="#F8C9BA" stroke="#592A35" stroke-width="3"/>
        <path d="M-67 20C-104-2-93-53-66-42C-60-55-38-55-34-36C-25-48 1-37-11-12C-18-1-33 12-45 19Z" fill="#B87579" stroke="#592A35" stroke-width="4"/>
        <circle cx="-62" cy="-8" r="9" fill="#FFF9E9" stroke="#592A35" stroke-width="3"/>
      </g>
      <path d="M237 77q18 4 24 18" fill="none" stroke="#592A35" stroke-width="1.4"/>
      <rect x="262" y="80" width="48" height="34" rx="4" transform="rotate(10 286 97)" fill="#FFF9E9" stroke="#B87579" stroke-width="2"/>
      <path d="M286 91c4-6 12 3 0 10c-12-7-4-16 0-10Z" fill="#F4A7B9" stroke="#592A35" stroke-width="1.6"/>
    </svg>`;
  }

  return `<svg viewBox="0 0 360 210" role="presentation" focusable="false">
    ${frame}
    <path d="M228 87q34-22 69-25q-8 27-34 42q28 14 35 44q-37-6-74-26Z" fill="#F4A7B9" stroke="#592A35" stroke-width="4" stroke-linejoin="round"/>
    <ellipse cx="172" cy="108" rx="72" ry="46" fill="#F8C9BA" stroke="#592A35" stroke-width="4.4"/>
    <ellipse cx="184" cy="127" rx="55" ry="24" fill="#FFF4D8" opacity=".65"/>
    <path d="M128 79q-8 8 0 15" fill="none" stroke="#592A35" stroke-width="1.8" opacity=".4"/>
    <circle cx="139" cy="94" r="8" fill="#592A35"/>
    <circle cx="136" cy="91" r="2.6" fill="#FFF9E9"/>
    <ellipse cx="122" cy="109" rx="9" ry="5" fill="#F4A7B9" opacity=".8"/>
    <path d="M110 104q4 5 9 1" fill="none" stroke="#592A35" stroke-width="2"/>
    <path d="M250 54c7-12 25-2 0 12c-25-14-7-24 0-12Z" fill="#F4A7B9" stroke="#592A35" stroke-width="2"/>
    <circle cx="82" cy="79" r="5" fill="#FFF9E9" stroke="#592A35" stroke-width="1.5" opacity=".7"/>
    <circle cx="67" cy="61" r="3.6" fill="#FFF9E9" stroke="#592A35" stroke-width="1.4" opacity=".6"/>
  </svg>`;
}
