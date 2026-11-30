/* ==========================================================================
   crumple-paper.js
   A card-sized crumpled-paper reveal, powered by a shared WebGL2 paper engine.

   The hard part — a 24-keyframe crumple solve, a generated crease field, a
   two-sided paper shader, and a soft contact shadow — comes from the free
   "CrumpledPaper Reveal" component by Matthias Ölschlegel (Mattoel), adapted
   here for a plain browser page. The wrapper, letter artwork, interactions and
   accessibility are ours. See README.md in this folder for the attribution.

   No React, no Framer runtime: the engine is shared by every card and rendered
   into an offscreen WebGL canvas, then copied into each card's 2D canvas.
   ========================================================================== */

import { LETTER_PRESETS, drawLetterTexture, loadLetterDecor } from "./letter-art.js";
import { createScene, loadCrumpleData } from "./crumple-engine.js";

const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const escapeHTML = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (character) => {
    return {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    }[character];
  });

// Resolve beside this module so the deck works from /lost, /deep/lost/page
// and /dev/paper.html alike. `new URL(..., import.meta.url)` is page-agnostic.
const DEFAULT_DATA_URL = new URL("./assets/crumple.bin", import.meta.url).href;

const dataPromises = new Map();
let scenePromise = null;
let keyCounter = 0;

function getData(url) {
  if (!dataPromises.has(url)) {
    const promise = loadCrumpleData(url).catch((err) => {
      dataPromises.delete(url);
      throw err;
    });
    dataPromises.set(url, promise);
  }
  return dataPromises.get(url);
}

function getScene(dataUrl) {
  if (!scenePromise) {
    scenePromise = Promise.all([
      getData(dataUrl || DEFAULT_DATA_URL),
      document.fonts?.ready || Promise.resolve(),
    ])
      .then(([data]) => {
        const canvas = document.createElement("canvas");
        canvas.width = 4;
        canvas.height = 4;
        return createScene(canvas, data);
      })
      .catch((err) => {
        scenePromise = null;
        throw err;
      });
  }
  return scenePromise;
}

/**
 * @param {HTMLElement} stage
 * @param {object} options
 */
export function createCrumplePaper(stage, options = {}) {
  const preset = {
    ...(LETTER_PRESETS[options.variant || "hand"] || LETTER_PRESETS.hand),
    ...(options.letter || {}),
  };
  const label = options.label || "a letter that was thrown away";
  const captionClosed = options.caption || "click to unfold";
  const captionOpen = options.openCaption || preset.signature;
  const duration = options.duration || 1180;
  const seed = options.seed || 7;
  const ariaLabel = options.ariaLabel || `Unfold: ${label}`;
  const ariaLabelOpen = options.ariaLabelOpen || `Crumple: ${label}`;

  const root = document.createElement("button");
  root.type = "button";
  root.className = "cp";
  root.dataset.variant = preset.variant;
  root.setAttribute("aria-expanded", "false");
  root.setAttribute("aria-label", ariaLabel);
  root.innerHTML = `
    <canvas class="cp-canvas" aria-hidden="true"></canvas>
    <span class="cp-fallback" aria-hidden="true"></span>
    <span class="cp-focus" aria-hidden="true"></span>
    <span class="cp-badge" aria-hidden="true">${escapeHTML(options.badge || (preset.variant === "memo" ? "returned" : "found"))}</span>
    <span class="cp-label" aria-hidden="true">${escapeHTML(captionClosed)}</span>
    <span class="sr-only">${escapeHTML(label)}. ${escapeHTML(preset.date || "")} ${escapeHTML(preset.salutation)} ${escapeHTML(preset.body)} ${escapeHTML(preset.signature)}</span>
  `;
  stage.appendChild(root);

  const canvas = root.querySelector(".cp-canvas");
  const ctx = canvas.getContext("2d");
  const fallback = root.querySelector(".cp-fallback");
  const labelEl = root.querySelector(".cp-label");
  const reduceMotion =
    typeof options.reducedMotion === "boolean"
      ? options.reducedMotion
      : window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const key = `cp-${++keyCounter}-${seed}`;

  let scene = null;
  let textureCanvas = null;
  let ready = false;
  let failed = false;
  let destroyed = false;

  let cssW = 0;
  let cssH = 0;
  let margin = 0;
  let dpr = 1;
  // The component's data runs from flat (0) to crumpled (1).
  let progress = 1;
  let target = 1;
  let from = 0;
  let animStart = 0;
  let animating = false;
  let hover = 0;
  let hoverTarget = 0;
  let pointer = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };
  let rake = 0.28;
  let rakeTarget = 0.28;
  let rakeAngle = options.rakeAngle || 2.35;
  let raf = 0;
  let lastTime = 0;
  let needsDraw = true;
  let resizeObserver = null;
  let sceneOpts = null;
  let item = null;
  let lastCanvasW = 0;
  let lastCanvasH = 0;

  const base = seed * 37.129;
  const rnd = (n) => {
    const v = Math.sin(base + n * 127.1) * 43758.5453;
    return v - Math.floor(v);
  };
  const tiltAxis = rnd(1) * Math.PI * 2;
  const tilt = (0.3 + 0.5 * rnd(2)) * (rnd(3) < 0.5 ? -1 : 1);
  const spin = rnd(4) * Math.PI * 2;
  const flatRot = (rnd(5) - 0.5) * 0.03;
  const offX = (rnd(6) - 0.5) * 0.07;
  const offY = (rnd(7) - 0.5) * 0.055;
  const curl = [rnd(8), rnd(9), rnd(10), rnd(11)].map((v) => v * v);

  function measure() {
    const r = root.getBoundingClientRect();
    if (!r.width || !r.height) return false;
    const nextW = r.width;
    const nextH = r.height;
    const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
    const nextMargin = Math.round(Math.max(nextW, nextH) * 0.1);
    const changed =
      Math.abs(nextW - cssW) > 0.5 ||
      Math.abs(nextH - cssH) > 0.5 ||
      nextDpr !== dpr ||
      nextMargin !== margin;
    cssW = nextW;
    cssH = nextH;
    dpr = nextDpr;
    margin = nextMargin;
    // Keep the existing backing bitmap intact until draw() copies the new
    // WebGL frame; mutating canvas.width/height here blanks the paper during resize.
    canvas.style.left = `${-margin}px`;
    canvas.style.top = `${-margin}px`;
    canvas.style.width = `${cssW + margin * 2}px`;
    canvas.style.height = `${cssH + margin * 2}px`;
    if (changed) {
      sceneOpts = {
        width: cssW,
        height: cssH,
        margin,
        dpr,
        creases: 0.62,
        creaseAngle: 48,
        lift: 0.004,
        ballSize: options.ballSize || 1.35,
        paper: preset.back || preset.paper || "#f4ecdb",
        gloss: options.gloss ?? 0.34,
        grain: 1,
        rakeElev: 0.32,
        inset: [0, 0, 0, 0],
        radii: [0, 0, 0, 0],
        shadow: options.shadow || "rgba(89, 42, 53, 0.42)",
        shadowAmt: options.shadowAmount ?? 1.3,
        ao: 1,
        show: 0.5,
        keyDir: [-0.2635, 0.3387, 0.9033],
        fillDir: [0.722, -0.309, 0.619],
        seed: options.creaseSeed || 7,
      };
      needsDraw = true;
    }
    return true;
  }

  function makeItem() {
    return {
      key,
      x: 0,
      y: 0,
      w: cssW,
      h: cssH,
      progress,
      tiltAxis,
      tilt,
      spin,
      flatRot,
      offX,
      offY,
      curl,
      rake,
      rakeAngle,
      focus: [0.5, 0.5],
      flip: [0, 0],
      hoverLift: hover,
      fold: 0,
      foldJitter: [0, 0, 0],
    };
  }

  function draw() {
    if (!scene || !sceneOpts || !ready || failed) return;
    if (!scene.creaseReady(cssW, cssH, dpr, sceneOpts.seed)) {
      scene.pumpCrease(12);
      needsDraw = true;
    }
    item = makeItem();
    let out;
    try {
      out = scene.render(sceneOpts, [item]);
    } catch (err) {
      console.warn("Crumple render failed; using the flat fallback.", err);
      fallbackMode();
      return;
    }
    if (!out || !out.pw || !out.ph) return;
    if (canvas.width !== out.pw || canvas.height !== out.ph) {
      canvas.width = out.pw;
      canvas.height = out.ph;
    }
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(
      scene.canvas,
      0,
      scene.canvas.height - out.ph,
      out.pw,
      out.ph,
      0,
      0,
      out.pw,
      out.ph
    );
    lastCanvasW = out.pw;
    lastCanvasH = out.ph;
    if (scene.creaseReady(cssW, cssH, dpr, sceneOpts.seed)) {
      needsDraw = false;
    }
  }

  function loop(time) {
    raf = 0;
    if (destroyed || failed) return;
    if (!lastTime) lastTime = time;
    const dt = Math.min(0.05, (time - lastTime) / 1000);
    lastTime = time;
    let moving = false;

    if (animating) {
      const t = clamp((time - animStart) / (reduceMotion ? 1 : duration), 0, 1);
      const e = reduceMotion ? t : easeInOutCubic(t);
      progress = from + (target - from) * e;
      if (t >= 1) {
        progress = target;
        animating = false;
      }
      moving = t < 1;
      needsDraw = true;
    }

    const pe = 1 - Math.exp(-dt * 8);
    const prevX = pointer.x;
    const prevY = pointer.y;
    pointer.x += (pointer.tx - pointer.x) * pe;
    pointer.y += (pointer.ty - pointer.y) * pe;
    const pointerMoving = Math.abs(pointer.x - prevX) + Math.abs(pointer.y - prevY) > 0.0004;
    if (pointerMoving) {
      const dx = pointer.x - 0.5;
      const dy = pointer.y - 0.5;
      rakeAngle = Math.atan2(-dy, dx);
    }

    const he = 1 - Math.exp(-dt * 6);
    hover += (hoverTarget - hover) * he;
    const hoverMoving = Math.abs(hoverTarget - hover) > 0.002;
    rakeTarget = 0.22 + 0.36 * hover;
    rake += (rakeTarget - rake) * he;

    const fading = scene && scene.fading ? scene.fading(key) : false;
    if (moving || hoverMoving || pointerMoving || fading || needsDraw) {
      draw();
      raf = requestAnimationFrame(loop);
    } else {
      draw();
      lastTime = 0;
    }
  }

  function start() {
    if (!raf && !destroyed && !failed) raf = requestAnimationFrame(loop);
  }

  function setOpen(next) {
    if (destroyed || failed) return;
    // progress 0 = open sheet, progress 1 = crumpled ball.
    target = next ? 0 : 1;
    from = progress;
    animStart = performance.now();
    animating = true;
    if (reduceMotion) {
      progress = target;
      animating = false;
    }
    root.classList.toggle("is-open", next);
    root.setAttribute("aria-expanded", next ? "true" : "false");
    root.setAttribute("aria-label", next ? ariaLabelOpen : ariaLabel);
    labelEl.textContent = next ? captionOpen : captionClosed;
    if (options.onToggle) options.onToggle(next, root);
    if (options.onSound) {
      // One timed cue per gesture: open with the forward crinkle, fold with
      // the reversed cut. `duration` is the actual unfold/fold animation.
      options.onSound(
        "crinkle",
        next ? 1 : 0.8,
        next ? "open" : "close",
        reduceMotion ? 0 : duration
      );
    }
    start();
  }

  function toggle() {
    const isOpen = target < 0.5;
    setOpen(!isOpen);
  }

  function fallbackMode() {
    if (failed) return;
    failed = true;
    root.classList.add("is-fallback");
    canvas.style.display = "none";
    if (!fallback.querySelector("img") && textureCanvas) {
      const img = document.createElement("img");
      img.src = textureCanvas.toDataURL("image/jpeg", 0.86);
      img.alt = "";
      fallback.appendChild(img);
    }
    root.setAttribute("aria-label", target > 0.5 ? ariaLabel : ariaLabelOpen);
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  }

  function onPointerMove(e) {
    if (failed) return;
    const r = root.getBoundingClientRect();
    pointer.tx = clamp((e.clientX - r.left) / r.width, 0, 1);
    pointer.ty = clamp((e.clientY - r.top) / r.height, 0, 1);
    start();
  }
  function onPointerEnter() {
    if (failed) return;
    hoverTarget = 1;
    start();
  }
  function onPointerLeave() {
    if (failed) return;
    hoverTarget = 0;
    pointer.tx = 0.5;
    pointer.ty = 0.5;
    start();
  }
  function onKeyDown(e) {
    if (e.key === "Escape" && target < 0.5) setOpen(false);
  }

  root.addEventListener("click", toggle);
  root.addEventListener("pointermove", onPointerMove, { passive: true });
  root.addEventListener("pointerenter", onPointerEnter);
  root.addEventListener("pointerleave", onPointerLeave);
  root.addEventListener("keydown", onKeyDown);
  resizeObserver = new ResizeObserver(() => {
    if (measure()) start();
  });
  resizeObserver.observe(root);
  measure();

  const boot = (async () => {
    const fonts = document.fonts && document.fonts.load
      ? Promise.race([
          Promise.all([
            document.fonts.load('400 40px "Lovely Jackie"').catch(() => null),
            document.fonts.ready.catch(() => null),
          ]),
          new Promise((resolve) => setTimeout(resolve, 1600)),
        ])
      : Promise.resolve();
    const [, decor] = await Promise.all([fonts, loadLetterDecor()]);
    if (destroyed) return;
    textureCanvas = drawLetterTexture(preset, decor);
    if (!fallback.querySelector("img")) {
      const img = document.createElement("img");
      img.src = textureCanvas.toDataURL("image/jpeg", 0.82);
      img.alt = "";
      fallback.appendChild(img);
    }
    const s = await getScene(options.dataUrl);
    if (destroyed) return;
    scene = s;
    scene.setImage(key, textureCanvas, true);
    ready = true;
    measure();
    needsDraw = true;
    start();
    // Pump the first crease map immediately; the card appears as soon as the
    // generated crease field is ready.
    const pump = () => {
      if (destroyed || failed) return;
      if (!scene.creaseReady(cssW, cssH, dpr, sceneOpts.seed)) {
        scene.pumpCrease(10);
        requestAnimationFrame(pump);
      } else {
        needsDraw = true;
        start();
      }
    };
    requestAnimationFrame(pump);
  })().catch((err) => {
    console.warn("Crumple paper could not start; using the flat fallback.", err);
    fallbackMode();
  });

  const api = {
    root,
    ready: boot,
    open: () => setOpen(true),
    close: () => setOpen(false),
    toggle,
    get isOpen() {
      return target < 0.5;
    },
    get progress() {
      return progress;
    },
    destroy() {
      destroyed = true;
      if (raf) cancelAnimationFrame(raf);
      resizeObserver?.disconnect();
      root.removeEventListener("click", toggle);
      root.removeEventListener("pointermove", onPointerMove);
      root.removeEventListener("pointerenter", onPointerEnter);
      root.removeEventListener("pointerleave", onPointerLeave);
      root.removeEventListener("keydown", onKeyDown);
      if (scene) {
        try {
          scene.removeItem(key);
        } catch {}
      }
      root.remove();
    },
  };

  return api;
}

export { LETTER_PRESETS };
export default createCrumplePaper;
