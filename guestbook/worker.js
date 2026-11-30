/* Miso's lost mailbox — a tiny shared guestbook.
 *
 * GET  /notes  → { notes: [{ id, name, message, at }, ...] }
 * POST /notes  → { note: { ... } }
 *
 * Cloudflare Worker + KV. Messages are plain text, capped at 140 characters,
 * and capped at the 40 most recent. The page renders them with textContent.
 */

const MAX_NOTES = 40;
const MAX_MESSAGE = 140;
const MAX_NAME = 24;

const SEED = {
  id: "miso-seed",
  name: "miso",
  message: "the warm one. always the warm one.",
  at: "2026-11-30T00:00:00.000Z",
};

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Max-Age": "86400",
};

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...CORS,
    },
  });
}

function clean(value, max) {
  return String(value ?? "")
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

async function readNotes(env) {
  let notes = await env.MISO_NOTES.get("notes", { type: "json" });
  if (!Array.isArray(notes) || !notes.length) {
    notes = [SEED];
    await env.MISO_NOTES.put("notes", JSON.stringify(notes));
  }
  return notes;
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS });
    }

    const url = new URL(request.url);
    if (url.pathname !== "/notes") return json({ error: "not found" }, 404);

    if (request.method === "GET") {
      const notes = await readNotes(env);
      return json({ notes: notes.slice(0, MAX_NOTES) });
    }

    if (request.method !== "POST") return json({ error: "method not allowed" }, 405);

    // A light per-IP brake. KV is eventually consistent, which is fine for a
    // 404 guestbook; this only stops obvious repeat submits.
    const ip = request.headers.get("cf-connecting-ip") || "unknown";
    const key = `rate:${ip}`;
    if (await env.MISO_NOTES.get(key)) {
      return json({ error: "give it a moment before leaving another note." }, 429);
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return json({ error: "send a little JSON." }, 400);
    }

    const message = clean(body?.message, MAX_MESSAGE);
    const name = clean(body?.name, MAX_NAME) || "someone lost";
    if (!message) return json({ error: "write a note first." }, 400);

    const notes = await readNotes(env);
    const note = {
      id: crypto.randomUUID(),
      name,
      message,
      at: new Date().toISOString(),
    };
    notes.unshift(note);
    await env.MISO_NOTES.put("notes", JSON.stringify(notes.slice(0, MAX_NOTES)));
    await env.MISO_NOTES.put(key, "1", { expirationTtl: 60 });

    return json({ note }, 201);
  },
};
