/* Miso — the cat state module for "Miso's Missing Home".
 *
 * createMiso(container, {
 *   assetBase: "/assets/cat",
 *   states: { idle: "miso-sad.webp", ... },
 *   posters: { idle: "miso-sad.png", ... },     // optional overrides
 *   onSpeak(text) {},
 *   onStateChange(name, previous) {},
 *   reducedMotion: "auto" | true | false,
 *   onReducedMotionChange(reduced) {},
 *   initialState: "idle",
 *   wideStates: ["excited", "home"],
 *   oneShotStates: ["curious", "eating", "excited", "home"],
 *   showProgress: true,
 *   alts: { ... },
 *   onError(name, src) {},
 * })
 *   -> { setState(name), say(text), setLoading(n), destroy(), el,
 *        state, reducedMotion, setReducedMotion(value) }
 *
 * The shell owns the paper frame and page layout. This module only fills
 * .miso-frame with the image and puts the speech line in .miso-bubble.
 */

// WebP keeps the cutout alpha smooth and is roughly 3x smaller than the
// matching GIF. If a WebP fails to decode, loadState tries the same
// basename with .gif, then the .png poster. A shell that passes the
// contract's .gif names works unchanged; it just skips the WebP step.
const DEFAULT_STATES = {
  idle: "miso-sad.webp",
  curious: "miso-curious.webp",
  eating: "miso-eating.webp",
  sleeping: "miso-sleeping.webp",
  excited: "miso-excited.webp",
  home: "miso-home.webp",
};

const DEFAULT_WIDE = ["excited", "home"];
const DEFAULT_ONE_SHOT = ["curious", "eating", "excited", "home"];
const DEFAULT_ALTS = {
  idle: "Miso, a small cream cat, sitting with a sad sigh.",
  curious: "Miso tilts her head, curious.",
  eating: "Miso happily eats a little fish.",
  sleeping: "Miso sleeps curled up on a pink cushion.",
  excited: "Miso bounds across the room, excited.",
  home: "A human hand and Miso's paw reach the door together as it opens.",
};

const FADE_MS = 180;
const TOTAL_NOTES = 3;

/* ------------------------------------------------------------------ */
/* Stylesheet                                                          */
/* ------------------------------------------------------------------ */

const css = {
  link: null,
  injected: false,
  users: 0,
};

function ensureStyles() {
  css.users += 1;
  if (typeof document === "undefined") return;

  try {
    const href = new URL("./miso.css", import.meta.url).href;
    if (css.link && css.link.isConnected) return;

    const existing = Array.from(
      document.querySelectorAll('link[rel~="stylesheet"]')
    ).find((link) => link.href === href);

    if (existing) {
      css.link = existing;
      css.injected = false;
      return;
    }

    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = href;
    link.dataset.misoStyles = "";
    (document.head || document.documentElement).append(link);
    css.link = link;
    css.injected = true;
  } catch {
    // A missing stylesheet must not stop the cat from rendering.
  }
}

function releaseStyles() {
  css.users = Math.max(0, css.users - 1);
  if (css.users === 0 && css.injected && css.link) {
    css.link.remove();
    css.link = null;
    css.injected = false;
  }
}

/* ------------------------------------------------------------------ */
/* URLs                                                                */
/* ------------------------------------------------------------------ */

function normalizeBase(base) {
  if (!base) return "/assets/cat";
  if (/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(base)) {
    return base.replace(/\/+$/, "");
  }
  if (base.startsWith("/")) return base.replace(/\/+$/, "");

  // The 404 page is served at /lost and /deep/lost/page. A relative
  // "./assets/cat" in the contract must still mean the site-root folder,
  // so root-normalize a leading ./ or a bare path.
  if (base.startsWith("../")) {
    try {
      return new URL(base, import.meta.url).href.replace(/\/+$/, "");
    } catch {
      return "/assets/cat";
    }
  }
  return "/" + base.replace(/^\.\//, "").replace(/^\/+/, "").replace(/\/+$/, "");
}

function joinAsset(src, base) {
  if (!src) return "";
  if (/^(?:[a-z][a-z0-9+.-]*:|\/\/|data:|blob:|\/)/i.test(src)) return src;

  if (typeof document !== "undefined") {
    try {
      const baseUrl = new URL(base.endsWith("/") ? base : base + "/", document.baseURI);
      return new URL(src, baseUrl).href;
    } catch {
      /* fall through */
    }
  }
  return base.replace(/\/+$/, "") + "/" + src.replace(/^\.?\//, "");
}

function posterFrom(src) {
  if (!src) return "";
  if (/\.png(?=([?#]|$))/i.test(src)) return src;
  if (!/\.(gif|webp|apng)(?=([?#]|$))/i.test(src)) return "";
  return src.replace(/\.(gif|webp|apng)(?=([?#]|$))/i, ".png");
}

/* ------------------------------------------------------------------ */
/* createMiso                                                          */
/* ------------------------------------------------------------------ */

export function createMiso(container, opts = {}) {
  const host =
    typeof container === "string" ? document.querySelector(container) : container;
  if (!host) {
    throw new Error("createMiso: container element not found");
  }

  ensureStyles();

  const assetBase = normalizeBase(opts.assetBase);
  const states = Object.assign({}, DEFAULT_STATES, opts.states || {});
  const posters = Object.assign({}, opts.posters || {});
  const wideStates = new Set(opts.wideStates || DEFAULT_WIDE);
  const oneShotStates = new Set(opts.oneShotStates || DEFAULT_ONE_SHOT);
  const alts = Object.assign({}, DEFAULT_ALTS, opts.alts || {});
  const showProgress = opts.showProgress !== false;
  const initialState =
    opts.initialState && states[opts.initialState] ? opts.initialState : "idle";

  const mql =
    typeof window !== "undefined" && typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-reduced-motion: reduce)")
      : null;

  let forcedReduced =
    typeof opts.reducedMotion === "boolean" ? opts.reducedMotion : null;
  let reduced = forcedReduced !== null ? forcedReduced : Boolean(mql && mql.matches);

  let currentState = initialState;
  let currentImg = null;
  let loadToken = 0;
  let destroyed = false;
  const timers = new Set();

  /* ---------------------------- DOM ---------------------------- */

  const root = document.createElement("div");
  root.className = "miso";
  root.dataset.state = initialState;
  root.dataset.wide = String(wideStates.has(initialState));
  root.dataset.reducedMotion = String(reduced);
  root.dataset.loading = "0";
  root.setAttribute("role", "group");
  root.setAttribute("aria-label", "Miso the cat");

  const frame = document.createElement("div");
  frame.className = "miso-frame";

  const poster = document.createElement("img");
  poster.className = "miso-poster";
  poster.alt = "";
  poster.setAttribute("aria-hidden", "true");
  poster.decoding = "async";
  poster.draggable = false;
  poster.style.opacity = "0";
  poster.addEventListener("load", () => {
    if (destroyed || currentImg) return;
    poster.style.opacity = "1";
    poster.alt = alts[initialState] || "Miso the cat.";
    poster.removeAttribute("aria-hidden");
  });
  poster.addEventListener("error", () => {
    poster.style.display = "none";
  });
  frame.append(poster);

  const bubble = document.createElement("p");
  bubble.className = "miso-bubble";
  bubble.dataset.empty = "true";
  bubble.setAttribute("aria-live", "polite");
  bubble.setAttribute("aria-atomic", "true");

  root.append(frame, bubble);

  let progress = null;
  const dots = [];
  if (showProgress) {
    progress = document.createElement("div");
    progress.className = "miso-progress";
    progress.setAttribute("role", "progressbar");
    progress.setAttribute("aria-label", "Notes found");
    progress.setAttribute("aria-valuemin", "0");
    progress.setAttribute("aria-valuemax", String(TOTAL_NOTES));
    progress.setAttribute("aria-valuenow", "0");
    progress.setAttribute("aria-valuetext", `0 of ${TOTAL_NOTES} notes found`);
    for (let i = 0; i < TOTAL_NOTES; i += 1) {
      const dot = document.createElement("span");
      dot.className = "miso-progress-dot";
      dot.dataset.on = "false";
      dot.setAttribute("aria-hidden", "true");
      dots.push(dot);
      progress.append(dot);
    }
    root.append(progress);
  }

  host.append(root);

  /* -------------------------- helpers -------------------------- */

  function schedule(fn, ms) {
    const id = window.setTimeout(() => {
      timers.delete(id);
      fn();
    }, ms);
    timers.add(id);
    return id;
  }

  function sourceFor(name) {
    return joinAsset(states[name], assetBase);
  }

  function posterFor(name) {
    if (posters[name]) return joinAsset(posters[name], assetBase);
    return posterFrom(sourceFor(name));
  }

  function attemptList(name) {
    const primary = reduced ? posterFor(name) : sourceFor(name);
    if (!primary) return [];
    const list = [primary];
    if (!reduced) {
      if (/\.webp(?=([?#]|$))/i.test(primary)) {
        const gif = primary.replace(/\.webp(?=([?#]|$))/i, ".gif");
        if (gif && gif !== primary) list.push(gif);
      }
      const p = posterFor(name);
      if (p && !list.includes(p)) list.push(p);
    }
    return list;
  }

  function makeImage(name, isPoster) {
    const img = document.createElement("img");
    img.className = "miso-gif";
    img.alt = alts[name] || "Miso the cat.";
    img.dataset.state = name;
    img.dataset.active = "false";
    img.dataset.wide = String(wideStates.has(name));
    img.dataset.static = String(isPoster);
    img.decoding = "async";
    img.draggable = false;
    img.setAttribute("aria-hidden", "true");
    img.style.opacity = "0";
    img.style.transition = reduced ? "none" : `opacity ${FADE_MS}ms ease`;
    return img;
  }

  function activate(img, name, { initial, silent }) {
    if (destroyed) return;

    const previous = currentState;
    img.dataset.active = "true";
    img.style.opacity = "1";
    img.removeAttribute("aria-hidden");

    poster.dataset.active = "false";
    poster.style.opacity = "0";
    poster.setAttribute("aria-hidden", "true");
    poster.alt = "";

    const old = currentImg;
    currentImg = img;
    if (old && old !== img) {
      old.dataset.active = "false";
      old.style.opacity = "0";
      old.setAttribute("aria-hidden", "true");
      schedule(() => old.remove(), reduced ? 0 : FADE_MS + 80);
    }

    currentState = name;
    root.dataset.state = name;
    root.dataset.wide = String(wideStates.has(name));
    root.removeAttribute("data-pending");
    root.dataset.loaded = "true";

    if (!silent && (initial || previous !== name)) {
      if (typeof opts.onStateChange === "function") {
        opts.onStateChange(name, previous);
      }
    }
  }

  function loadState(name, { initial = false, silent = false } = {}) {
    if (destroyed) return false;
    const list = attemptList(name);
    if (!list.length) return false;

    const token = ++loadToken;
    root.dataset.pending = name;
    let attempt = 0;

    function tryNext() {
      if (destroyed || token !== loadToken) return;
      if (attempt >= list.length) {
        root.removeAttribute("data-pending");
        if (typeof opts.onError === "function") {
          opts.onError(name, list[list.length - 1] || "");
        }
        return;
      }

      const src = list[attempt];
      const isPoster = src === posterFor(name);
      attempt += 1;
      const img = makeImage(name, isPoster);
      let settled = false;

      const onLoad = () => {
        if (settled) return;
        if (!img.naturalWidth) {
          onError();
          return;
        }
        settled = true;
        img.removeEventListener("error", onError);
        if (destroyed || token !== loadToken) {
          img.remove();
          return;
        }
        activate(img, name, { initial, silent });
      };

      const onError = () => {
        if (settled) return;
        settled = true;
        img.removeEventListener("load", onLoad);
        img.remove();
        if (destroyed || token !== loadToken) return;
        tryNext();
      };

      img.addEventListener("load", onLoad, { once: true });
      img.addEventListener("error", onError, { once: true });
      frame.append(img);

      // Listeners are attached; setting src starts the fresh timeline.
      img.src = src;
    }

    tryNext();
    return true;
  }

  /* --------------------------- API ---------------------------- */

  function cancelPending() {
    loadToken += 1;
    root.removeAttribute("data-pending");
    for (const img of frame.querySelectorAll('.miso-gif[data-active="false"]')) {
      img.remove();
    }
  }

  function setState(name) {
    if (destroyed) return false;
    if (!name || !states[name]) return false;

    const same = name === currentState;
    if (same && !oneShotStates.has(name)) {
      // A loop is already playing; don't restart it. If a different state
      // is still loading, the click means "stay here": cancel that load.
      // If the loop failed and no image is visible, fall through and retry.
      const pending = root.dataset.pending;
      if (currentImg) {
        if (pending && pending !== name) cancelPending();
        return true;
      }
      if (pending === name) return true;
      if (pending) cancelPending();
    }

    // One-shots always get a fresh image element, so they restart at frame 0.
    // Loops that change also get a fresh element; a loop that is already
    // playing is handled above and is never restarted.
    return loadState(name, { silent: false });
  }

  function say(text) {
    if (destroyed) return;
    const message = text == null ? "" : String(text).trim();
    const changed = bubble.textContent !== message;
    if (changed) {
      bubble.textContent = message;
      bubble.dataset.empty = message ? "false" : "true";
    }
    if (typeof opts.onSpeak === "function") opts.onSpeak(message);
  }

  function setLoading(n) {
    if (destroyed) return 0;
    const value = Math.max(
      0,
      Math.min(TOTAL_NOTES, Math.round(Number(n)) || 0)
    );
    root.dataset.loading = String(value);
    for (let i = 0; i < dots.length; i += 1) {
      dots[i].dataset.on = String(i < value);
    }
    if (progress) {
      progress.setAttribute("aria-valuenow", String(value));
      progress.setAttribute(
        "aria-valuetext",
        `${value} of ${TOTAL_NOTES} notes found`
      );
    }
    return value;
  }

  function motionState() {
    const pending = root.dataset.pending;
    return pending && states[pending] ? pending : currentState;
  }

  function setReducedMotion(value) {
    if (destroyed) return reduced;
    let next;
    if (value === "auto" || value == null) {
      forcedReduced = null;
      next = Boolean(mql && mql.matches);
    } else {
      forcedReduced = Boolean(value);
      next = forcedReduced;
    }
    if (next !== reduced) {
      reduced = next;
      root.dataset.reducedMotion = String(reduced);
      if (typeof opts.onReducedMotionChange === "function") {
        opts.onReducedMotionChange(reduced);
      }
      loadState(motionState(), { silent: true });
    }
    return reduced;
  }

  function onMotionChange(event) {
    if (forcedReduced !== null) return;
    if (event.matches === reduced) return;
    reduced = event.matches;
    root.dataset.reducedMotion = String(reduced);
    if (typeof opts.onReducedMotionChange === "function") {
      opts.onReducedMotionChange(reduced);
    }
    loadState(motionState(), { silent: true });
  }

  function destroy() {
    if (destroyed) return;
    destroyed = true;
    loadToken += 1;
    if (mql) {
      if (typeof mql.removeEventListener === "function") {
        mql.removeEventListener("change", onMotionChange);
      } else if (typeof mql.removeListener === "function") {
        mql.removeListener(onMotionChange);
      }
    }
    for (const id of timers) window.clearTimeout(id);
    timers.clear();
    root.remove();
    currentImg = null;
    releaseStyles();
  }

  /* -------------------------- start up ------------------------- */

  const initialPoster = posterFor(initialState);
  if (initialPoster) poster.src = initialPoster;

  if (mql) {
    if (typeof mql.addEventListener === "function") {
      mql.addEventListener("change", onMotionChange);
    } else if (typeof mql.addListener === "function") {
      mql.addListener(onMotionChange);
    }
  }

  setLoading(0);
  loadState(initialState, { initial: true });

  return {
    el: root,
    setState,
    say,
    setLoading,
    destroy,
    setReducedMotion,
    get state() {
      return currentState;
    },
    get reducedMotion() {
      return reduced;
    },
  };
}
