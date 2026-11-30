import {
  preloadPaperSound,
  playPaperSound,
  isPaperSoundEnabled,
  setPaperSoundEnabled,
} from "/src/paper-sound.js";

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const isNarrow = () => window.matchMedia("(max-width: 700px)").matches;

// Keep the animated cat on normal connections, but do not make a slow phone
// download/decode the 137 KB idle loop just to sit on the first screen.
const connection =
  navigator.connection || navigator.mozConnection || navigator.webkitConnection || {};
const slowConnection =
  connection.saveData === true ||
  /(^|-)2g$/.test(connection.effectiveType || "") ||
  /(^|-)3g$/.test(connection.effectiveType || "") ||
  (typeof connection.downlink === "number" && connection.downlink > 0 && connection.downlink < 1.5);
const canAnimateIdle = !reduceMotion && !slowConnection;

const el = {
  path: $("#missing-path"),
  pathHint: $("#path-hint"),
  secretStamp: $("#secret-stamp"),
  secretNote: $("#secret-note"),
  misoMount: $("#miso-mount"),
  misoSpeech: $("#miso-speech"),
  goHome: $("#go-home"),
  notesFinish: $("#notes-finish"),
  noteDeck: $("#note-deck"),
  scratchTray: $("#scratch-tray"),
  scratchKicker: $("#scratch-kicker"),
  scratchInstruction: $("#scratch-instruction"),
  scratchMount: $("#scratch-mount"),
  scratchReveal: $("#scratch-reveal"),
  scratchFound: $("#scratch-found"),
  noteLightbox: $("#note-lightbox"),
  readerStage: $("#note-reader-stage"),
  readerScratch: $("#note-reader-scratch"),
  readerTitle: $("#note-reader-title"),
  readerSpeech: $("#note-reader-speech"),
  readerClose: $("#reader-close"),
  homeOverlay: $("#home-overlay"),
  homeGif: $("#home-gif"),
  homeNow: $("#home-now"),
  homeStay: $("#home-stay"),
  creditsDialog: $("#credits-dialog"),
  creditsButton: $("#credits-button"),
  creditsClose: $("#credits-close"),
  soundToggle: $("#sound-toggle"),
  mailboxButton: $("#mailbox-button"),
  mailboxDialog: $("#mailbox-dialog"),
  mailboxClose: $("#mailbox-close"),
  mailboxNotes: $("#mailbox-notes"),
  mailboxForm: $("#mailbox-form"),
  mailboxName: $("#mailbox-name"),
  mailboxMessage: $("#mailbox-message"),
  mailboxCount: $("#mailbox-count"),
  mailboxSubmit: $("#mailbox-submit"),
  mailboxStatus: $("#mailbox-status"),
};

const MAILBOX_API = "https://miso-guestbook.pranav-builds.workers.dev/notes";
const mailboxState = { notes: [], loaded: false, loading: null };

// The cleaned cutouts share a 480×400 canvas, so swapping poses never jumps.
// WebP is preferred by the cat module; the GIF/PNG names remain as fallbacks.
const originalGifs = {
  idle: "/assets/original/Sad Cat Sigh Loop Animation.gif",
  idleAnimated: "/assets/original/Sad Cat Sigh Loop Animation.gif",
  curious: "/assets/cattools/cat-sitting.png",
  eating: "/assets/cattools/cat-sitting.png",
  sleeping: "/assets/cattools/cat-sleeping.png",
  excited: "/assets/cattools/cat-sitting.png",
  home: "/assets/cattools/cat-sitting.png",
};

const cleanGifs = {
  idle: "/assets/cat/miso-sad-still.webp",
  idleAnimated: "/assets/cat/miso-sad.webp",
  curious: "/assets/cat/miso-curious.webp",
  eating: "/assets/cat/miso-eating.webp",
  sleeping: "/assets/cat/miso-sleeping.webp",
  excited: "/assets/cat/miso-excited.webp",
  home: "/assets/cat/miso-home.webp",
};

const originalHomeGif =
  "/assets/original/Kitty%E2%80%99s%20Heartwarming%20Doorway%20Greeting.gif";

// Three memories, three palette papers. No hunger/sleep narration: the cat
// remembers fragments, and the player opens them. The hidden pictures are still
// fish / moon / key, but their labels stay mysterious.
const notes = {
  fish: {
    id: "fish",
    name: "first",
    variant: "blue",
    label: "Open the first crumpled note",
    openLabel: "Fold the first crumpled note and put it back",
    caption: "the first note",
    tag: "the first note",
    kicker: "NOTE ONE · A MEMORY",
    instruction: "rub the ink. there's something small underneath.",
    word: "kitchen",
    letter: {
      date: "found in a coat pocket",
      salutation: "to whoever finds this,",
      body: "there is a little fish in here. i remember a kitchen window, and the light moving on the floor.",
      signature: "— miso",
      paper: "#F8C9BA",
      back: "#F3C0AE",
      ink: "#592A35",
      dateColor: "rgba(89,42,53,0.62)",
      signatureColor: "rgba(89,42,53,0.9)",
      ruleColor: "rgba(89,42,53,0.18)",
      markColor: "rgba(89,42,53,0.56)",
      motif: "fish",
      dateSize: 34,
      salutationSize: 46,
      bodySize: 54,
      lineHeight: 72,
    },
    line: "that one was in my coat pocket. go on.",
    doneLine: "the kitchen window. i remember now.",
  },
  moon: {
    id: "moon",
    name: "second",
    variant: "hand",
    label: "Open the second crumpled note",
    openLabel: "Fold the second crumpled note and put it back",
    caption: "the second note",
    tag: "the second note",
    kicker: "NOTE TWO · A MEMORY",
    instruction: "rub the ink. it's warmer underneath.",
    word: "warm",
    letter: {
      date: "folded twice",
      salutation: "to whoever finds this,",
      body: "there was a warm spot by the door. i kept it for later. i think it is still under the ink.",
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
    line: "this one's warm. i don't remember why.",
    doneLine: "the warm spot by the door. it was mine.",
  },
  key: {
    id: "key",
    name: "third",
    variant: "memo",
    label: "Open the third crumpled note",
    openLabel: "Fold the third crumpled note and put it back",
    caption: "the third note",
    tag: "the third note",
    kicker: "NOTE THREE · A MEMORY",
    instruction: "rub the ink. gently. this one is old.",
    word: "red",
    letter: {
      date: "do not lose this one",
      salutation: "to whoever finds this,",
      body: "red door. brass key. third turn. if you find it, don't let me miss it.",
      signature: "— miso",
      paper: "#B87579",
      back: "#A9686F",
      ink: "#FFF1CB",
      stampColor: "rgba(255,241,203,0.82)",
      signatureColor: "rgba(255,241,203,0.86)",
      motif: "key",
      dateSize: 34,
      salutationSize: 46,
      bodySize: 54,
      lineHeight: 72,
    },
    line: "this one has a little door in it. be gentle.",
    doneLine: "the red door. you found it.",
  },
};

const found = { fish: false, moon: false, key: false };
const allFound = () => found.fish && found.moon && found.key;

let miso = null;
let deck = null;
let scratchFactory = null;
let fallbackCat = null;
let activeNote = null;
let homeTimer = 0;
const scratchInstances = new Map();
let lastFocus = null;

const reader = {
  open: false,
  id: null,
  card: null,
  cardParent: null,
  cardNext: null,
  trayParent: null,
  trayNext: null,
  closeTimer: 0,
  returnFocus: null,
};

// ---------- utilities ----------
function safePath() {
  let p = location.pathname || "/";
  try { p = decodeURIComponent(p); } catch {}
  if (p === "/404.html" || p === "/404" || p === "/404/") p = "/lost";
  return p.length > 80 ? p.slice(0, 77) + "…" : p;
}

function say(text) {
  if (el.misoSpeech) el.misoSpeech.textContent = text;
  if (el.readerSpeech) el.readerSpeech.textContent = text;
  if (miso?.say) {
    try { miso.say(text); } catch {}
  }
}

function setCat(state, { speak = false, text = "" } = {}) {
  const wide = state === "excited" || state === "home";
  el.misoMount.dataset.wide = wide ? "true" : "false";

  if (miso?.setState) {
    try { miso.setState(state); } catch {}
  } else if (fallbackCat) {
    const primary = cleanGifs[state] || originalGifs.idle;
    const fallback = originalGifs[state] || originalGifs.idle;
    fallbackCat.dataset.state = state;
    fallbackCat.onerror = () => {
      fallbackCat.onerror = null;
      fallbackCat.src = fallback;
    };
    fallbackCat.src = primary;
    fallbackCat.alt = state === "idle"
      ? "Miso, a small sad cat, sitting alone"
      : `Miso the cat, ${state}`;
  }

  if (speak && text) say(text);
}

function upgradeIdleToAnimation() {
  if (!canAnimateIdle) return;
  const run = () => {
    // Never yank the cat out from under someone who is already playing.
    if (!miso || reader.open || activeNote || found.fish || found.moon || found.key) return;
    if (document.hidden) return;
    setCat("idleAnimated");
  };
  if (document.readyState === "complete") window.setTimeout(run, 900);
  else window.addEventListener("load", () => window.setTimeout(run, 900), { once: true });
}

function goBack() {
  // history.length is 2 in a fresh tab (about:blank + this page), so the old
  // check sent judges to a blank page. Only use history when we can see that
  // we actually arrived from another page on this site; otherwise go home.
  let sameSiteReferrer = false;
  try {
    sameSiteReferrer =
      Boolean(document.referrer) && new URL(document.referrer).origin === location.origin;
  } catch {
    sameSiteReferrer = false;
  }
  if (sameSiteReferrer && history.length > 1) history.back();
  else location.assign("/");
}

function wireBack() {
  ["#back-button", "#back-button-2", "#back-button-3"].forEach((sel) => {
    $(sel)?.addEventListener("click", goBack);
  });
}

// ---------- completion ----------
function finishStory() {
  if (el.notesFinish) el.notesFinish.hidden = false;
  setCat("curious", { speak: true, text: "you go first. no — together." });
}

// ---------- scratch / reveals ----------
function handleReveal(id) {
  if (!notes[id] || found[id]) return;
  found[id] = true;
  if (el.scratchFound) el.scratchFound.hidden = false;
  if (el.scratchReveal) {
    el.scratchReveal.textContent = "Already found";
    el.scratchReveal.disabled = true;
  }

  if (allFound()) {
    finishStory();
    return;
  }

  setCat("curious", { speak: true, text: notes[id].doneLine });
}

function insertBack(node, parent, next) {
  if (!node || !parent) return;
  if (next && next.parentElement === parent) parent.insertBefore(node, next);
  else parent.appendChild(node);
}

function restoreReaderCard() {
  if (!reader.card) return;
  const card = reader.card;
  if (card.parentElement === el.readerStage) {
    insertBack(card, reader.cardParent, reader.cardNext);
  }
  reader.card = null;
  reader.cardParent = null;
  reader.cardNext = null;
}

function openReader(id, cardEl) {
  if (!el.noteLightbox || !cardEl) {
    showScratch(id);
    return;
  }

  clearTimeout(reader.closeTimer);
  reader.closeTimer = 0;

  if (reader.open && reader.card && reader.card !== cardEl) {
    restoreReaderCard();
  }

  if (!reader.card || reader.card !== cardEl) {
    reader.card = cardEl;
    reader.cardParent = cardEl.parentElement;
    reader.cardNext = cardEl.nextSibling;
    el.readerStage.appendChild(cardEl);
  }

  if (!reader.trayParent) {
    reader.trayParent = el.scratchTray.parentElement;
    reader.trayNext = el.scratchTray.nextSibling;
  }
  if (el.scratchTray.parentElement !== el.readerScratch) {
    el.readerScratch.appendChild(el.scratchTray);
  }

  reader.open = true;
  reader.id = id;
  reader.returnFocus = cardEl;
  el.noteLightbox.hidden = false;
  el.noteLightbox.classList.add("is-open");
  setInert(true);
  document.body.style.overflow = "hidden";
  if (el.readerTitle) {
    el.readerTitle.textContent = `A CRUMPLED NOTE · ${notes[id]?.tag?.toUpperCase() || ""}`;
  }
  if (el.readerSpeech) {
    const thoughts = {
      fish: "that one was in my coat pocket. rub the ink.",
      moon: "this one's warm. rub it gently.",
      key: "this one has a little door in it. be careful.",
    };
    el.readerSpeech.textContent = thoughts[id] || "rub the ink. it's hiding something.";
  }

  // Create/refresh the scratch at the reader's width, not the small deck's.
  showScratch(id);

  setTimeout(() => {
    if (reader.open) el.readerClose?.focus({ preventScroll: true });
  }, reduceMotion ? 0 : 160);
}

function scheduleReaderFinish(delay) {
  clearTimeout(reader.closeTimer);
  reader.closeTimer = setTimeout(finishReaderClose, Math.max(0, delay));
}

function finishReaderClose() {
  if (!reader.open) return;
  clearTimeout(reader.closeTimer);
  reader.closeTimer = 0;

  const card = reader.card;
  if (card && card.parentElement === el.readerStage) {
    insertBack(card, reader.cardParent, reader.cardNext);
  }

  if (el.scratchTray.parentElement === el.readerScratch) {
    insertBack(el.scratchTray, reader.trayParent, reader.trayNext);
  }
  el.scratchTray.hidden = true;
  el.scratchTray.classList.remove("has-module");

  el.noteLightbox.hidden = true;
  el.noteLightbox.classList.remove("is-open");
  setInert(false);
  document.body.style.overflow = "";

  const focusTarget = card && card.isConnected ? card : null;
  reader.open = false;
  reader.id = null;
  reader.card = null;
  reader.cardParent = null;
  reader.cardNext = null;
  reader.trayParent = null;
  reader.trayNext = null;
  reader.returnFocus = null;

  if (focusTarget) {
    setTimeout(() => focusTarget.focus({ preventScroll: true }), 0);
  }
}

function requestReaderClose() {
  if (!reader.open) return;
  if (deck?.close) {
    const didClose = deck.close();
    if (!didClose) scheduleReaderFinish(reduceMotion ? 0 : 900);
  } else {
    scheduleReaderFinish(reduceMotion ? 0 : 900);
  }
}

function handleReaderDeckClose(id) {
  if (!reader.open || reader.id !== id) return;
  scheduleReaderFinish(reduceMotion ? 0 : 1200);
}

function wireReader() {
  el.readerClose?.addEventListener("click", requestReaderClose);
  el.noteLightbox?.addEventListener("click", (event) => {
    if (event.target === el.noteLightbox || event.target.closest("[data-reader-close]")) {
      requestReaderClose();
    }
  });
  el.noteLightbox?.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      requestReaderClose();
      return;
    }
    if (event.key !== "Tab") return;
    const focusables = [...el.noteLightbox.querySelectorAll("button, a[href], [tabindex]:not([tabindex='-1'])")]
      .filter((node) => !node.hidden && !node.disabled && node.getClientRects().length);
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });
}

function showScratch(id) {
  activeNote = id;
  if (!el.scratchTray) return;
  el.scratchTray.hidden = false;
  if (el.scratchKicker) el.scratchKicker.textContent = notes[id].kicker;
  if (el.scratchInstruction) el.scratchInstruction.textContent = notes[id].instruction;
  if (el.scratchFound) el.scratchFound.hidden = !found[id];

  if (scratchFactory) {
    // Keep a visible, non-drag way to solve the ink. The canvas reveal is the
    // hand interaction; this button is the keyboard / assistive escape hatch.
    if (el.scratchReveal) {
      el.scratchReveal.hidden = false;
      el.scratchReveal.textContent = found[id] ? "Already found" : "Reveal it for me";
      el.scratchReveal.disabled = found[id];
    }
    el.scratchTray.classList.add("has-module");
    if (!scratchInstances.size) el.scratchMount.innerHTML = "";
    let entry = scratchInstances.get(id);
    if (!entry) {
      const slot = document.createElement("div");
      slot.className = "scratch-slot";
      el.scratchMount.appendChild(slot);
      let inst = null;
      try {
        inst = scratchFactory(slot, {
          kind: id,
          label: notes[id].instruction,
          reducedMotion: reduceMotion,
          onProgress: () => {},
          onReveal: () => handleReveal(id),
          onSound: () => {},
        });
      } catch (err) {
        console.warn("Scratch module failed for", id, err);
      }
      entry = { slot, inst };
      scratchInstances.set(id, entry);
    }
    if (!entry.inst) {
      el.scratchTray.classList.remove("has-module");
      if (el.scratchReveal) el.scratchReveal.hidden = false;
      renderFallbackScratch(id);
      return;
    }
    for (const [key, value] of scratchInstances) {
      value.slot.hidden = key !== id;
    }
    if (found[id] && entry.inst?.reveal) {
      try { entry.inst.reveal(); } catch {}
    }
  } else {
    el.scratchTray.classList.remove("has-module");
    renderFallbackScratch(id);
  }

  if (!reader.open && isNarrow()) {
    setTimeout(() => {
      el.scratchTray.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
    }, 120);
  }
}

function renderFallbackScratch(id) {
  if (el.scratchReveal) {
    el.scratchReveal.hidden = false;
    el.scratchReveal.textContent = found[id] ? "Already found" : "Reveal the ink";
    el.scratchReveal.disabled = found[id];
  }
  if (!el.scratchMount) return;
  const icons = {
    fish: `<svg viewBox="0 0 64 40" aria-hidden="true"><path d="M6 20c9-12 24-13 38-6l14-10v32L44 26C30 33 15 32 6 20Z"/><circle cx="17" cy="17" r="2.5"/><path d="M28 13c5 5 5 9 0 14"/></svg>`,
    moon: `<svg viewBox="0 0 64 52" aria-hidden="true"><path d="M39 6c-14 5-19 23-8 35 5 6 13 7 21 3-16 1-24-14-16-27 3-5 7-9 12-11H39Z"/><path d="M48 6h12M54 1v10M41 2h5"/></svg>`,
    key: `<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="22" cy="24" r="12"/><path d="m30 32 26 26M46 48l7 7M39 41l7 7"/></svg>`,
  };
  el.scratchMount.innerHTML = `
    <div class="scratch-fallback" data-revealed="${found[id] ? "true" : "false"}">
      <span class="scratch-ink">${notes[id].word}</span>
      <span class="scratch-icon">${icons[id]}</span>
      <span class="scratch-rub">rub here</span>
    </div>
  `;
}

function openNote(id) {
  if (!notes[id]) return;
  if (deck?.open) {
    try { deck.open(id); } catch {}
    return;
  }
  $$(".note-fallback").forEach((button) => {
    button.setAttribute("aria-expanded", button.dataset.note === id ? "true" : "false");
  });
  activeNote = id;
  setCat("curious", {
    speak: true,
    text: notes[id].line,
  });
  showScratch(id);
}

function wireFallbackNotes() {
  $$(".note-fallback").forEach((button) => {
    if (button.dataset.wired === "true") return;
    button.dataset.wired = "true";
    button.addEventListener("click", () => openNote(button.dataset.note));
  });
}

// ---------- home overlay ----------
function setInert(on) {
  [$(".topbar"), $(".page"), $(".footer")].forEach((node) => {
    if (node) node.inert = on;
  });
}

function homeSource() {
  return cleanGifs.home;
}

function showHome() {
  if (!el.homeOverlay) return;
  lastFocus = document.activeElement;
  el.homeOverlay.hidden = false;
  el.homeOverlay.classList.add("is-open");
  setInert(true);
  document.body.style.overflow = "hidden";
  setCat("home");
  if (el.homeGif) {
    el.homeGif.onerror = () => {
      el.homeGif.onerror = null;
      el.homeGif.src = originalHomeGif;
    };
    if (!el.homeGif.getAttribute("src")) el.homeGif.src = homeSource();
  }
  clearTimeout(homeTimer);
  homeTimer = setTimeout(() => {
    el.homeNow?.focus({ preventScroll: true });
  }, reduceMotion ? 0 : 700);
}

function closeHome() {
  if (!el.homeOverlay) return;
  clearTimeout(homeTimer);
  el.homeOverlay.hidden = true;
  el.homeOverlay.classList.remove("is-open");
  setInert(false);
  document.body.style.overflow = "";
  // The wide home artwork stays inside the overlay. Put the transparent
  // portrait back so the cat still looks at home on the page itself.
  setCat("curious");
  if (lastFocus?.focus) lastFocus.focus({ preventScroll: true });
}

function wireHomeOverlay() {
  el.goHome?.addEventListener("click", showHome);
  el.homeStay?.addEventListener("click", closeHome);
  el.homeOverlay?.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      closeHome();
      return;
    }
    if (event.key !== "Tab") return;
    const focusables = [...el.homeOverlay.querySelectorAll("a, button")].filter(
      (node) => !node.hidden && !node.disabled
    );
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });
}

// ---------- paper sound ----------
function armPaperSound() {
  // Fetching/decoding audio before a gesture costs bandwidth on first paint and
  // makes some browsers log an AudioContext warning. Arm it on first intent.
  preloadPaperSound();
  window.removeEventListener("pointerdown", armPaperSound);
  window.removeEventListener("keydown", armPaperSound);
}

function wireSound() {
  const button = el.soundToggle;
  const paint = () => {
    const on = isPaperSoundEnabled();
    if (button) {
      button.setAttribute("aria-pressed", String(on));
      button.textContent = on ? "sound: on" : "sound: off";
    }
  };
  paint();
  button?.addEventListener("click", () => {
    const on = setPaperSoundEnabled(!isPaperSoundEnabled());
    paint();
    if (on) preloadPaperSound();
  });
  if (isPaperSoundEnabled()) {
    window.addEventListener("pointerdown", armPaperSound, { once: true, passive: true });
    window.addEventListener("keydown", armPaperSound, { once: true });
  }
}

// ---------- credits ----------
function wireCredits() {
  el.creditsButton?.addEventListener("click", () => {
    if (el.creditsDialog?.showModal) el.creditsDialog.showModal();
    else el.creditsDialog?.setAttribute("open", "");
  });
  el.creditsClose?.addEventListener("click", () => el.creditsDialog?.close());
  el.creditsDialog?.addEventListener("click", (event) => {
    if (event.target === el.creditsDialog) el.creditsDialog.close();
  });
}

// ---------- boot ----------
let deckLoading = null;
let scratchLoading = null;

// The crumpled-paper engine is the heaviest part of the page (module + engine +
// texture). Keep it off the first-paint critical path: load it when the browser
// is idle, or the moment someone reaches for the notes.
function loadDeck() {
  if (deck) return Promise.resolve(deck);
  if (deckLoading) return deckLoading;
  deckLoading = import("/src/paper-notes.js")
    .then((mod) => {
      if (typeof mod.createNoteDeck !== "function") {
        throw new Error("paper deck module missing createNoteDeck");
      }
      el.noteDeck.innerHTML = "";
      deck = mod.createNoteDeck(el.noteDeck, {
        assetBase: "/vendor/paper",
        ballSize: 2.05,
        onSound: (kind, strength, action, duration) => {
          if (action === "open" || action === "close") {
            playPaperSound(action, duration, strength);
          }
        },
        notes: Object.values(notes).map((note) => ({
          id: note.id,
          variant: note.variant,
          label: note.label,
          caption: note.caption,
          letter: note.letter,
        })),
        onOpen: (id, cardEl) => {
          activeNote = id;
          openReader(id, cardEl);
          if (!found[id]) {
            setCat("curious", { speak: true, text: notes[id].line });
          }
        },
        onClose: (id) => handleReaderDeckClose(id),
        onReady: () => el.noteDeck.classList.add("is-ready"),
      });
      return deck;
    })
    .catch((err) => {
      console.warn("Paper deck failed to mount", err);
      deckLoading = null;
      wireFallbackNotes();
      return null;
    });
  return deckLoading;
}

// The scratch canvas is only needed once a note is open. Load it on idle or
// first intent; until then the accessible "Reveal the ink" fallback is live.
function loadScratch() {
  if (scratchFactory) return Promise.resolve(scratchFactory);
  if (scratchLoading) return scratchLoading;
  scratchLoading = import("/src/scratch-note.js")
    .then((mod) => {
      if (typeof mod.createScratchNote !== "function") {
        throw new Error("scratch module missing createScratchNote");
      }
      scratchFactory = mod.createScratchNote;
      if (activeNote && el.scratchTray && !el.scratchTray.hidden) {
        showScratch(activeNote);
      }
      return scratchFactory;
    })
    .catch((err) => {
      console.warn("Scratch module failed to load", err);
      return null;
    });
  return scratchLoading;
}

function scheduleModuleLoads() {
  const start = () => {
    loadDeck();
    loadScratch();
  };
  const kick = () => {
    // requestIdleCallback can be throttled in background/headless tabs. A plain
    // timer guarantees the interaction modules arrive shortly after paint.
    setTimeout(start, 700);
    if ("requestIdleCallback" in window) requestIdleCallback(start, { timeout: 1800 });
  };
  if (document.readyState === "complete") {
    kick();
    return;
  }
  window.addEventListener("load", kick, { once: true });
}

async function bootModules() {
  const misoResult = await Promise.allSettled([import("/src/miso.js")]).then((r) => r[0]);

  if (misoResult.status === "fulfilled" && typeof misoResult.value.createMiso === "function") {
    try {
      // Keep a poster/fallback behind the module. The module's own images are
      // transparent while loading; if a cleaned asset is missing, the cat does
      // not vanish from the frame.
      if (!el.misoMount.querySelector(".miso-fallback")) {
        el.misoMount.insertAdjacentHTML(
          "afterbegin",
          '<img class="miso-fallback" src="/assets/cat/miso-sad-still.webp" alt="Miso, a small cream cat, sitting with a sad sigh." width="480" height="400" decoding="async" />'
        );
      }
      miso = misoResult.value.createMiso(el.misoMount, {
        assetBase: "/assets/cat",
        states: {
          idle: "miso-sad-still.webp",
          idleAnimated: "miso-sad.webp",
          curious: "miso-curious.webp",
          eating: "miso-eating.webp",
          sleeping: "miso-sleeping.webp",
          excited: "miso-excited.webp",
          home: "miso-home.webp",
        },
        posters: {
          idle: "miso-sad-still.webp",
          idleAnimated: "miso-sad.png",
        },
        alts: {
          idle: "Miso, a small cream cat, sitting quietly.",
          idleAnimated: "Miso, a small cream cat, sitting with a sad sigh.",
        },
        reducedMotion: reduceMotion,
        onSpeak: (text) => {
          if (el.misoSpeech && text) el.misoSpeech.textContent = text;
        },
      });
      setCat("idle");
      say("i found three crumpled things. one of them feels like home. will you open them with me?");
      upgradeIdleToAnimation();
    } catch (err) {
      console.warn("Miso module failed to mount", err);
    }
  }
  if (!miso) {
    fallbackCat = el.misoMount.querySelector(".miso-fallback");
    setCat("idle");
  }

  document.body.dataset.ready = "true";
}

// ---------- the lost mailbox ----------
function mailboxDate(iso) {
  try {
    return new Intl.DateTimeFormat("en", { day: "numeric", month: "short" }).format(new Date(iso));
  } catch {
    return "";
  }
}

function renderMailbox(notes) {
  if (!el.mailboxNotes) return;
  el.mailboxNotes.replaceChildren();
  if (!notes.length) {
    const empty = document.createElement("p");
    empty.className = "mailbox-empty";
    empty.textContent = "the mailbox is empty. be the first.";
    el.mailboxNotes.append(empty);
    return;
  }
  for (const note of notes.slice(0, 6)) {
    const item = document.createElement("p");
    item.className = "mailbox-note";
    item.textContent = note.message;
    const meta = document.createElement("b");
    meta.textContent = `${note.name || "someone lost"}${note.at ? " · " + mailboxDate(note.at) : ""}`;
    item.append(meta);
    el.mailboxNotes.append(item);
  }
}

function loadMailbox() {
  if (mailboxState.loading) return mailboxState.loading;
  if (mailboxState.loaded) return Promise.resolve();
  if (!navigator.onLine) {
    if (el.mailboxStatus) el.mailboxStatus.textContent = "the mailbox needs the internet. the rest of the page still works offline.";
    if (el.mailboxSubmit) el.mailboxSubmit.disabled = true;
    return Promise.resolve();
  }
  mailboxState.loading = fetch(MAILBOX_API, { cache: "no-store" })
    .then((response) => {
      if (!response.ok) throw new Error(`mailbox ${response.status}`);
      return response.json();
    })
    .then((data) => {
      mailboxState.notes = Array.isArray(data.notes) ? data.notes : [];
      mailboxState.loaded = true;
      renderMailbox(mailboxState.notes);
    })
    .catch(() => {
      if (el.mailboxNotes) {
        el.mailboxNotes.innerHTML = '<p class="mailbox-empty">the mailbox is asleep. try again in a moment.</p>';
      }
    })
    .finally(() => {
      mailboxState.loading = null;
    });
  return mailboxState.loading;
}

function openMailbox() {
  if (!el.mailboxDialog) return;
  if (typeof el.mailboxDialog.showModal === "function") el.mailboxDialog.showModal();
  else el.mailboxDialog.setAttribute("open", "");
  loadMailbox();
}

async function submitMailbox(event) {
  event.preventDefault();
  if (!el.mailboxMessage || !el.mailboxSubmit) return;
  const message = el.mailboxMessage.value.trim();
  if (!message) {
    if (el.mailboxStatus) el.mailboxStatus.textContent = "write a note first.";
    el.mailboxMessage.focus();
    return;
  }
  if (!navigator.onLine) {
    if (el.mailboxStatus) el.mailboxStatus.textContent = "the mailbox needs the internet for this part.";
    return;
  }
  el.mailboxSubmit.disabled = true;
  if (el.mailboxStatus) el.mailboxStatus.textContent = "posting your note…";
  try {
    const response = await fetch(MAILBOX_API, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: el.mailboxName?.value.trim() || "", message }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || "the mailbox did not take it.");
    if (data.note) mailboxState.notes.unshift(data.note);
    mailboxState.loaded = true;
    renderMailbox(mailboxState.notes);
    el.mailboxForm.reset();
    if (el.mailboxCount) el.mailboxCount.textContent = "0 / 140";
    if (el.mailboxStatus) el.mailboxStatus.textContent = "your note is in the mailbox. thank you.";
  } catch (error) {
    if (el.mailboxStatus) el.mailboxStatus.textContent = error.message || "the mailbox is asleep. try again.";
  } finally {
    el.mailboxSubmit.disabled = false;
  }
}

function wireMailbox() {
  el.mailboxButton?.addEventListener("click", openMailbox);
  el.mailboxClose?.addEventListener("click", () => el.mailboxDialog?.close());
  el.mailboxDialog?.addEventListener("click", (event) => {
    if (event.target === el.mailboxDialog) el.mailboxDialog.close();
  });
  el.mailboxMessage?.addEventListener("input", () => {
    if (el.mailboxCount) el.mailboxCount.textContent = `${el.mailboxMessage.value.length} / 140`;
  });
  el.mailboxForm?.addEventListener("submit", submitMailbox);
  window.addEventListener("online", () => {
    if (el.mailboxSubmit) el.mailboxSubmit.disabled = false;
  });
}

// ---------- the small secret ----------
function wireSecret() {
  if (!el.secretStamp || !el.secretNote) return;
  let taps = 0;
  el.secretStamp.addEventListener("click", () => {
    taps += 1;
    if (taps < 5) {
      if (taps === 1) el.secretStamp.title = "keep going…";
      return;
    }
    el.secretNote.hidden = false;
    el.secretStamp.textContent = "YOU FOUND MISO";
    el.secretStamp.title = "a very small draft, found in the wastebasket";
  });
}

// ---------- offline ----------
function wireOffline() {
  const status = $("#offline-status");
  let cacheReady = false;
  const paint = () => {
    const offline = !navigator.onLine;
    document.body.classList.toggle("is-offline", offline);
    if (!status) return;
    if (!("serviceWorker" in navigator)) {
      status.textContent = "offline copy: not supported";
      return;
    }
    if (!cacheReady) {
      status.textContent = "offline copy: warming up…";
      return;
    }
    status.textContent = offline ? "offline copy: active" : "offline copy: ready";
  };

  paint();
  window.addEventListener("online", paint);
  window.addEventListener("offline", paint);

  if (!("serviceWorker" in navigator)) return;
  navigator.serviceWorker
    .register("/sw.js")
    .then(() => {
      navigator.serviceWorker.ready.then(() => {
        cacheReady = true;
        paint();
      });
      navigator.serviceWorker.addEventListener("controllerchange", paint);
    })
    .catch((err) => {
      console.warn("Offline worker failed to register", err);
      if (status) status.textContent = "offline copy: unavailable";
    });
}

function wireDeckIntent() {
  const start = () => {
    loadDeck().catch(() => {});
    loadScratch().catch(() => {});
  };
  el.noteDeck?.addEventListener("pointerenter", start, { once: true });
  el.noteDeck?.addEventListener("pointerdown", start, { once: true });
  el.noteDeck?.addEventListener("focusin", start, { once: true });
  scheduleModuleLoads();
}

function init() {
  const path = safePath();
  if (el.path) el.path.textContent = path;
  if (el.pathHint && /(^|\/)(home|index|start|main|front-desk|welcome)(\/|$)/i.test(path)) {
    el.pathHint.innerHTML = 'that looks like the way home. <a href="/">it is right here <span aria-hidden="true">→</span></a>';
    el.pathHint.hidden = false;
  }
  wireBack();
  wireHomeOverlay();
  wireReader();
  wireSound();
  wireCredits();
  wireOffline();
  wireSecret();
  wireMailbox();
  el.scratchReveal?.addEventListener("click", () => {
    if (!activeNote) return;
    const entry = scratchInstances.get(activeNote);
    if (entry?.inst?.reveal) {
      try { entry.inst.reveal(); } catch {}
    } else {
      handleReveal(activeNote);
      renderFallbackScratch(activeNote);
    }
  });
  // Start with the fallback interaction available; the modules replace it when ready.
  wireFallbackNotes();
  fallbackCat = el.misoMount.querySelector(".miso-fallback");
  setCat("idle");
  bootModules();
  wireDeckIntent();
}

init();
