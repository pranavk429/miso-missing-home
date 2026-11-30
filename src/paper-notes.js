/* ==========================================================================
   paper-notes.js — Miso's three crumpled notes
   --------------------------------------------------------------------------
   createNoteDeck(container, { assetBase, notes, onOpen, onClose, onReady })
     -> { open(id), close(), reset(), destroy(), cards, el, current }

   The heavy lifting (the real crumpled-paper mesh, crease field and light) is
   the free CrumpledPaper Reveal component by Matthias Ölschlegel (Mattoel),
   adapted in ../vendor/paper/. Letter art, deck layout, copy, fallback and
   interaction here are original. Keep the attribution if you reuse it.

   One note is open at a time. onOpen(id, cardEl) fires as the card begins to
   unfold, so the shell can position its scratch tray against cardEl.

   `notes` entries are { id, variant, caption, label, letter: { date,
   salutation, body, signature } }. `caption` is the tiny paper tag; `label`
   is the button's purpose. Relative `assetBase` values fall back to the
   module-relative vendor data (the safe path from any page depth); absolute
   paths/URLs can override it. The deck also emits noteopen / noteclose /
   noteready CustomEvents on its root element.
   ========================================================================== */

import {
  createCrumplePaper,
  LETTER_PRESETS,
} from "../vendor/paper/crumple-paper.js";

const DECK_CSS_URL = new URL("../vendor/paper/note-deck.css", import.meta.url).href;
const DEFAULT_DATA_URL = new URL(
  "../vendor/paper/assets/crumple.bin",
  import.meta.url
).href;

/* --------------------------------------------------------------------------
   copy
   -------------------------------------------------------------------------- */

export const NOTE_DEFAULTS = [
  {
    id: "fish",
    name: "first",
    variant: "blue",
    caption: "the first note",
    label: "Open the first crumpled note: a little fish is hiding inside",
    openLabel: "Fold the first crumpled note and put it back",
    seed: 3,
    creaseSeed: 7,
    letter: {
      date: "found in a coat pocket",
      salutation: "to whoever finds this,",
      body:
        "there is a little fish in here. i remember a kitchen window, and the light moving on the floor.",
      signature: "— miso",
      paper: "#F8C9BA",
      back: "#F3C0AE",
      ink: "#592A35",
      motif: "fish",
      dateSize: 34,
      salutationSize: 46,
      bodySize: 54,
      lineHeight: 72,
    },
  },
  {
    id: "moon",
    name: "second",
    variant: "hand",
    caption: "the second note",
    label: "Open the second crumpled note: a warm spot is hiding under the ink",
    openLabel: "Fold the second crumpled note and put it back",
    seed: 8,
    creaseSeed: 11,
    letter: {
      date: "folded twice",
      salutation: "to whoever finds this,",
      body:
        "there was a warm spot by the door. i kept it for later. i think it is still under the ink.",
      signature: "— miso",
      paper: "#FFF1CB",
      back: "#F6E3B8",
      ink: "#592A35",
      motif: "moon",
      dateSize: 34,
      salutationSize: 46,
      bodySize: 54,
      lineHeight: 72,
    },
  },
  {
    id: "key",
    name: "third",
    variant: "memo",
    caption: "the third note",
    label: "Open the third crumpled note: the key to the little red door",
    openLabel: "Fold the third crumpled note and keep the key safe",
    seed: 12,
    creaseSeed: 15,
    letter: {
      date: "do not lose this one",
      salutation: "to whoever finds this,",
      body:
        "red door. brass key. third turn. if you find it, don't let me miss it.",
      signature: "— miso",
      paper: "#B87579",
      back: "#A9686F",
      ink: "#FFF1CB",
      stampText: "404",
      stampSub: "RETURN TO MISO",
      motif: "key",
      dateSize: 34,
      salutationSize: 46,
      bodySize: 54,
      lineHeight: 72,
    },
  },
];

/* --------------------------------------------------------------------------
   small helpers
   -------------------------------------------------------------------------- */

let deckSeq = 0;

function ensureStyles() {
  if (typeof document === "undefined") return;
  const already = [...document.querySelectorAll('link[rel="stylesheet"]')].some(
    (link) => link.href === DECK_CSS_URL
  );
  if (already || document.querySelector('link[data-paper-notes-styles="deck"]')) {
    return;
  }
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = DECK_CSS_URL;
  link.dataset.paperNotesStyles = "deck";
  (document.head || document.documentElement).appendChild(link);
}

ensureStyles();

function asElement(container) {
  if (typeof container === "string") {
    return document.querySelector(container);
  }
  return container && container.nodeType === 1 ? container : null;
}

function safeToken(value) {
  return String(value || "note")
    .replace(/[^a-zA-Z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "") || "note";
}

function supportsWebGL2() {
  try {
    const probe = document.createElement("canvas");
    const gl = probe.getContext("webgl2");
    if (!gl) return false;
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return true;
  } catch {
    return false;
  }
}

function resolveDataUrl(assetBase) {
  // The module-relative path is deliberately page-agnostic. An explicit
  // absolute assetBase can still point somewhere else (a CDN, a copy).
  if (!assetBase || typeof assetBase !== "string") return DEFAULT_DATA_URL;
  try {
    if (!/^(?:[a-z]+:)?\/\//i.test(assetBase) && !assetBase.startsWith("/")) {
      return DEFAULT_DATA_URL;
    }
    return new URL(
      `${assetBase.replace(/\/+$/, "")}/assets/crumple.bin`,
      document.baseURI
    ).href;
  } catch {
    return DEFAULT_DATA_URL;
  }
}

function normaliseNotes(input) {
  const source =
    Array.isArray(input) && input.length ? input : NOTE_DEFAULTS.slice();
  const seen = new Set();

  return source.map((raw, index) => {
    const value = raw && typeof raw === "object" ? raw : {};
    const matched = NOTE_DEFAULTS.find((note) => note.id === value.id) || null;
    const base = matched || {};
    const variant =
      value.variant && LETTER_PRESETS[value.variant]
        ? value.variant
        : base.variant && LETTER_PRESETS[base.variant]
          ? base.variant
          : "hand";
    const preset = LETTER_PRESETS[variant];
    const baseLetter = base.letter || {};
    const letterSource =
      typeof value.letter === "string"
        ? { ...baseLetter, body: value.letter }
        : { ...baseLetter, ...(value.letter || {}) };

    // Start from the variant preset so a custom note that only supplies a
    // body still has a date, salutation and signature. Then layer our story
    // copy on top. Force the variant so colour and artwork cannot disagree.
    const letter = {
      ...preset,
      ...letterSource,
      variant,
    };

    const id = String(value.id || `note-${index + 1}`);
    if (seen.has(id)) {
      throw new TypeError(`createNoteDeck: note id "${id}" is used twice.`);
    }
    seen.add(id);

    const caption = value.caption || base.caption || "open me";
    const name = value.name || base.name || "note";
    const label =
      value.label ||
      base.label ||
      `Open the ${name} note: a message is folded inside`;
    const openLabel =
      value.openLabel ||
      base.openLabel ||
      `Fold the ${name} note and put it back on the desk`;

    return {
      ...base,
      ...value,
      id,
      name,
      variant,
      caption,
      label,
      openLabel,
      letter,
      seed: Number.isFinite(value.seed)
        ? value.seed
        : Number.isFinite(base.seed)
          ? base.seed
          : index + 3,
      creaseSeed: Number.isFinite(value.creaseSeed)
        ? value.creaseSeed
        : Number.isFinite(base.creaseSeed)
          ? base.creaseSeed
          : index + 7,
    };
  });
}

function buildFallback(note) {
  const wrap = document.createElement("span");
  wrap.className = "pn-fallback";
  wrap.setAttribute("aria-hidden", "true");

  const sheet = document.createElement("span");
  sheet.className = "pn-fallback-sheet";

  const text = document.createElement("span");
  text.className = "pn-fallback-text";

  const date = document.createElement("span");
  date.className = "pn-fallback-date";
  date.textContent = note.letter.date || "";

  const salutation = document.createElement("span");
  salutation.className = "pn-fallback-salutation";
  salutation.textContent = note.letter.salutation || "";

  const body = document.createElement("span");
  body.className = "pn-fallback-body";
  body.textContent = note.letter.body || "";

  const signature = document.createElement("span");
  signature.className = "pn-fallback-signature";
  signature.textContent = note.letter.signature || "";

  text.append(date, salutation, body, signature);
  sheet.append(buildDecorations(), text);
  wrap.append(sheet);
  return wrap;
}

function buildPlaceholder() {
  const wrap = document.createElement("span");
  wrap.className = "pn-placeholder";
  wrap.setAttribute("aria-hidden", "true");
  const ball = document.createElement("span");
  ball.className = "pn-ball";
  wrap.append(ball);
  return wrap;
}

function buildStamp(note) {
  const badge = document.createElement("span");
  badge.className = "cp-badge";
  badge.setAttribute("aria-hidden", "true");
  badge.textContent = note.badge || "open";
  return badge;
}

function buildLabel(note) {
  const label = document.createElement("span");
  label.className = "cp-label";
  label.setAttribute("aria-hidden", "true");
  label.textContent = note.caption;
  return label;
}

function buildFocus() {
  const focus = document.createElement("span");
  focus.className = "cp-focus";
  focus.setAttribute("aria-hidden", "true");
  return focus;
}

function buildDecorations() {
  const wrap = document.createElement("span");
  wrap.className = "pn-decor";
  wrap.setAttribute("aria-hidden", "true");

  const bow = document.createElement("img");
  bow.className = "pn-bow";
  bow.src = "/assets/cattools/bow-large.png";
  bow.alt = "";
  bow.draggable = false;
  bow.decoding = "async";

  const paw = document.createElement("img");
  paw.className = "pn-paw";
  paw.src = "/assets/cattools/paw.webp";
  paw.alt = "";
  paw.draggable = false;
  paw.decoding = "async";

  wrap.append(bow, paw);
  return wrap;
}

/* --------------------------------------------------------------------------
   createNoteDeck
   -------------------------------------------------------------------------- */

export function createNoteDeck(container, options = {}) {
  const mount = asElement(container);
  if (!mount) {
    throw new TypeError("createNoteDeck(container): no container element found.");
  }

  ensureStyles();

  const notes = normaliseNotes(options.notes);

  // Mount into the caller's container rather than nesting a second
  // `.note-deck` inside it. The shell already gives us `#note-deck`, and
  // nesting would double its `.note-deck.is-ready` margins.
  const root = mount;
  const original = {
    className: root.className,
    id: root.id,
    role: root.getAttribute("role"),
    ariaLabel: root.getAttribute("aria-label"),
    ariaBusy: root.getAttribute("aria-busy"),
  };
  const fallbackId = `paper-notes-${++deckSeq}`;
  if (!root.id) root.id = safeToken(options.id || fallbackId);
  const descriptionPrefix = safeToken(root.id || fallbackId);
  root.replaceChildren();
  root.classList.add("note-deck");
  root.setAttribute("role", "group");
  root.setAttribute("aria-label", options.label || "Miso's three crumpled notes");
  root.setAttribute("aria-busy", "true");

  const track = document.createElement("div");
  track.className = "note-deck-track";
  root.appendChild(track);

  const live = document.createElement("p");
  live.className = "sr-only";
  live.setAttribute("aria-live", "polite");
  live.setAttribute("aria-atomic", "true");
  root.appendChild(live);

  const cards = [];
  const byId = new Map();
  const descriptions = [];
  const dataUrl = resolveDataUrl(options.assetBase);
  const useWebGL =
    !options.forceFallback &&
    (options.forceWebGL || supportsWebGL2());

  let currentId = null;
  let destroyed = false;
  let readyCalled = false;

  function announce(message) {
    if (destroyed) return;
    live.textContent = message;
  }

  function emit(type, detail) {
    if (destroyed) return;
    root.dispatchEvent(
      new CustomEvent(type, { bubbles: true, detail })
    );
  }

  function setFlatVisual(card, open) {
    card.el.classList.toggle("is-open", open);
    card.el.setAttribute("aria-expanded", open ? "true" : "false");
    card.el.setAttribute("aria-label", open ? card.note.openLabel : card.note.label);
  }

  function closePrevious(previousId) {
    const previous = byId.get(previousId);
    if (!previous) return;
    if (previous.paper) {
      // currentId already points at the new card, so the card's own onToggle
      // for this close is intentionally ignored.
      previous.paper.close();
    } else {
      setFlatVisual(previous, false);
    }
    previous.el.classList.remove("is-current");
    announce(`Note closed: ${previous.note.caption}.`);
    emit("noteclose", { id: previousId, el: previous.el });
    options.onClose?.(previousId);
  }

  function handleToggle(noteId, open) {
    const card = byId.get(noteId);
    if (!card || destroyed) return;

    if (open) {
      if (currentId === noteId) return;
      const previousId = currentId;
      currentId = noteId;
      if (previousId) closePrevious(previousId);
      root.classList.add("has-open");
      card.el.classList.add("is-current");
      announce(`Note opened: ${card.note.caption}.`);
      emit("noteopen", { id: noteId, el: card.el });
      options.onOpen?.(noteId, card.el);
      return;
    }

    if (currentId !== noteId) return;
    currentId = null;
    root.classList.remove("has-open");
    card.el.classList.remove("is-current");
    announce(`Note closed: ${card.note.caption}.`);
    emit("noteclose", { id: noteId, el: card.el });
    options.onClose?.(noteId);
  }

  function setCardOpen(card, open) {
    if (open) {
      if (card.paper) {
        card.paper.open();
      } else {
        setFlatVisual(card, true);
        handleToggle(card.id, true);
      }
    } else if (card.paper) {
      if (card.paper.isOpen) card.paper.close();
    } else if (card.el.classList.contains("is-open")) {
      setFlatVisual(card, false);
      handleToggle(card.id, false);
    }
  }

  function makeDescription(note, index, host) {
    const description = document.createElement("span");
    description.className = "sr-only";
    description.id = `${descriptionPrefix}-desc-${index}-${safeToken(note.id)}`;
    const descriptionName =
      note.name && note.name !== "note" ? note.name : note.caption;
    description.textContent = [
      `${descriptionName} note.`,
      note.letter.date,
      note.letter.salutation,
      note.letter.body,
      note.letter.signature,
    ]
      .filter(Boolean)
      .join(" ");
    descriptions.push(description);
    host.appendChild(description);
    return description;
  }

  function attachCard(note, index, paper) {
    const el = paper ? paper.root : document.createElement("button");
    el.classList.add("note-card");
    el.dataset.note = note.id;
    el.dataset.variant = note.variant;
    el.style.setProperty("--pn-i", String(index));

    if (!paper) {
      el.type = "button";
      el.classList.add("note-card--flat", "is-fallback", "is-ready");
      el.setAttribute("aria-expanded", "false");
      el.setAttribute("aria-label", note.label);
      el.append(
        buildFallback(note),
        buildFocus(),
        buildStamp(note),
        buildLabel(note)
      );
      track.appendChild(el);
    } else {
      // The wrapper already appended its button to the track.
      const wrapperSr = el.querySelector(".sr-only");
      wrapperSr?.remove();
      const label = el.querySelector(".cp-label");
      const fallback = buildFallback(note);
      const placeholder = buildPlaceholder();
      if (label) {
        label.before(placeholder, fallback);
      } else {
        el.append(placeholder, fallback);
      }
    }

    const description = makeDescription(note, index, el);
    el.setAttribute("aria-describedby", description.id);

    const card = {
      id: note.id,
      note,
      el,
      root: el,
      paper: paper || null,
      get open() {
        return el.getAttribute("aria-expanded") === "true";
      },
      open() {
        deck.open(note.id);
      },
      close() {
        setCardOpen(card, false);
      },
    };

    cards.push(card);
    byId.set(note.id, card);

    if (!paper) {
      el.addEventListener("click", () => {
        if (destroyed) return;
        const next = el.getAttribute("aria-expanded") !== "true";
        // The flat fallback unfolds over ~600ms; keep its cue shorter than the
        // full 1180ms WebGL paper so the sound still ends with the motion.
        options.onSound?.(
          "crinkle",
          next ? 1 : 0.8,
          next ? "open" : "close",
          600
        );
        setFlatVisual(card, next);
        handleToggle(note.id, next);
      });
      el.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && card.open) {
          event.preventDefault();
          event.stopPropagation();
          setCardOpen(card, false);
        }
      });
    }

    return card;
  }

  // Create the cards in order. If the engine is unavailable, or one card's
  // setup throws, that card falls back to the real-sheet DOM version.
  for (let index = 0; index < notes.length; index += 1) {
    const note = notes[index];
    let paper = null;
    if (useWebGL) {
      try {
        paper = createCrumplePaper(track, {
          variant: note.variant,
          seed: note.seed,
          creaseSeed: note.creaseSeed,
          label: note.label,
          caption: note.caption,
          openCaption: note.openCaption || note.caption,
          ariaLabel: note.label,
          ariaLabelOpen: note.openLabel,
          badge: note.badge || "open",
          letter: note.letter,
          dataUrl,
          duration: options.duration,
          ballSize: options.ballSize,
          gloss: options.gloss,
          reducedMotion: options.reducedMotion,
          onSound: options.onSound,
          onToggle: (open) => handleToggle(note.id, open),
        });
      } catch (error) {
        if (options.debug) {
          console.warn("Note deck: paper card could not start; using flat fallback.", error);
        }
        paper = null;
      }
    }
    attachCard(note, index, paper);
  }

  // Layer-in the per-card readiness (the wrapper pumps its own crease map).
  for (const card of cards) {
    if (!card.paper) continue;
    card.paper.ready
      .then(() => {
        if (destroyed) return;
        card.el.classList.add("is-ready");
      })
      .catch(() => {
        // The wrapper already switches itself to .is-fallback.
      });
  }

  function onDeckKeyDown(event) {
    if (event.key === "Escape" && currentId) {
      const card = byId.get(currentId);
      if (card) setCardOpen(card, false);
    }
  }
  root.addEventListener("keydown", onDeckKeyDown);

  const ready = Promise.all(
    cards.map((card) => card.paper?.ready || Promise.resolve())
  )
    .catch(() => null)
    .then(() => {
      if (destroyed) return;
      for (const card of cards) card.el.classList.add("is-ready");
      root.classList.add("is-ready");
      root.setAttribute("aria-busy", "false");
      if (!readyCalled) {
        readyCalled = true;
        emit("noteready", { cards: cards.map((card) => card.el) });
        options.onReady?.();
      }
    });

  const deck = {
    el: root,
    cards,
    get current() {
      return currentId;
    },
    isOpen(noteId) {
      return currentId === noteId;
    },
    open(noteId) {
      const card = byId.get(String(noteId));
      if (!card || destroyed) return null;
      setCardOpen(card, true);
      return card.el;
    },
    close() {
      if (!currentId) return false;
      const card = byId.get(currentId);
      if (!card) return false;
      setCardOpen(card, false);
      return true;
    },
    reset() {
      if (destroyed) return;
      const openId = currentId;
      if (openId) {
        const card = byId.get(openId);
        if (card) setCardOpen(card, false);
      }
      // In case two cards are out of sync for any reason, put all of them
      // back without firing duplicate close callbacks.
      for (const card of cards) {
        if (card.paper) {
          if (card.paper.isOpen) card.paper.close();
        } else if (card.el.classList.contains("is-open")) {
          setFlatVisual(card, false);
        }
        card.el.classList.remove("is-current");
      }
      currentId = null;
      root.classList.remove("has-open");
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      root.removeEventListener("keydown", onDeckKeyDown);
      for (const card of cards) {
        if (card.paper) {
          try {
            card.paper.destroy();
          } catch {
            card.el.remove();
          }
        } else {
          card.el.remove();
        }
      }
      descriptions.forEach((description) => description.remove());
      live.remove();
      track.remove();
      root.className = original.className;
      if (original.id) root.id = original.id;
      else root.removeAttribute("id");
      if (original.role === null) root.removeAttribute("role");
      else root.setAttribute("role", original.role);
      if (original.ariaLabel === null) root.removeAttribute("aria-label");
      else root.setAttribute("aria-label", original.ariaLabel);
      if (original.ariaBusy === null) root.removeAttribute("aria-busy");
      else root.setAttribute("aria-busy", original.ariaBusy);
      byId.clear();
      cards.length = 0;
    },
    ready,
  };

  return deck;
}

export default createNoteDeck;
