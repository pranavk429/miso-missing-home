/* Paper crumble foley for the three crumpled notes.
 *
 * The source is a 6.97s Pixabay recording by Liecio. It is trimmed to 1.18s
 * so it ends exactly with the 1180ms crumple/unfold animation, and a reversed
 * 1.18s cut is used when the page folds back up. Nothing plays until a real
 * click/keypress opens a note, and the footer toggle can silence it.
 *
 * The engine passes the live animation duration so this stays in sync if the
 * paper timing ever changes.
 */

const FILES = {
  open: "/assets/audio/paper-open.mp3",
  close: "/assets/audio/paper-close.mp3",
};

const PREF_KEY = "miso-paper-sound";

function readPreference() {
  try {
    return window.localStorage.getItem(PREF_KEY) !== "off";
  } catch {
    return true;
  }
}

let enabled = readPreference();
let ctx = null;
let buffers = null;
let loading = null;
let activeSource = null;

function getContext() {
  if (ctx) return ctx;
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) return null;
  try {
    ctx = new AudioCtor();
  } catch {
    ctx = null;
  }
  return ctx;
}

async function loadBuffers() {
  if (buffers) return buffers;
  if (loading) return loading;
  const audio = getContext();
  if (!audio) return null;

  loading = Promise.all(
    Object.entries(FILES).map(async ([name, url]) => {
      const response = await fetch(url, { cache: "force-cache" });
      if (!response.ok) throw new Error(`paper sound ${response.status}`);
      const data = await response.arrayBuffer();
      return [name, await audio.decodeAudioData(data)];
    })
  )
    .then((entries) => {
      buffers = Object.fromEntries(entries);
      return buffers;
    })
    .catch((error) => {
      loading = null;
      throw error;
    });

  return loading;
}

export function preloadPaperSound() {
  if (!enabled) return;
  loadBuffers().catch(() => {
    /* A missing sound must never block the paper. */
  });
}

export async function playPaperSound(action = "open", durationMs = 1180, strength = 1) {
  if (!enabled || !(durationMs > 80)) return false;

  const audio = getContext();
  if (!audio) return false;

  // Must happen inside the click/keypress that opened or closed the paper.
  if (audio.state === "suspended") {
    try {
      await audio.resume();
    } catch {
      return false;
    }
  }

  let bank;
  try {
    bank = await loadBuffers();
  } catch {
    return false;
  }
  const buffer = bank?.[action] || bank?.open;
  if (!buffer) return false;

  const now = audio.currentTime;
  const playFor = Math.min(
    Math.max(0.12, Number(durationMs) / 1000),
    buffer.duration
  );
  const level = 0.7 * Math.min(1.25, Math.max(0.2, Number(strength) || 1));

  if (activeSource) {
    try {
      activeSource.stop(now);
    } catch {
      /* already finished */
    }
    activeSource = null;
  }

  const source = audio.createBufferSource();
  source.buffer = buffer;
  const gain = audio.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(level, now + 0.02);
  gain.gain.setValueAtTime(level, now + Math.max(0.05, playFor - 0.09));
  gain.gain.exponentialRampToValueAtTime(0.0001, now + playFor);
  source.connect(gain);
  gain.connect(audio.destination);
  source.start(now);
  source.stop(now + playFor + 0.01);
  activeSource = source;
  source.addEventListener(
    "ended",
    () => {
      if (activeSource === source) activeSource = null;
    },
    { once: true }
  );
  return true;
}

export function isPaperSoundEnabled() {
  return enabled;
}

export function setPaperSoundEnabled(value) {
  enabled = Boolean(value);
  try {
    window.localStorage.setItem(PREF_KEY, enabled ? "on" : "off");
  } catch {
    /* private mode */
  }
  if (!enabled && activeSource) {
    try {
      activeSource.stop();
    } catch {
      /* already finished */
    }
    activeSource = null;
  }
  if (enabled) preloadPaperSound();
  return enabled;
}
