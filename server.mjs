import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(fileURLToPath(new URL(".", import.meta.url)));
const PORT = Number(process.env.PORT || 4175);
const HOST = process.env.HOST || "127.0.0.1";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".bin": "application/octet-stream",
  ".mp4": "video/mp4",
  ".mp3": "audio/mpeg",
  ".m4a": "audio/mp4",
  ".ogg": "audio/ogg",
  ".md": "text/markdown; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
};

function safePath(urlPath) {
  const decoded = decodeURIComponent(urlPath.split("?")[0]);
  const clean = normalize(decoded).replace(/^(\.\.[/\\])+/, "");
  const full = resolve(join(ROOT, clean));
  if (full !== ROOT && !full.startsWith(ROOT + sep)) return null;
  return full;
}

async function send(res, status, filePath, extra = {}) {
  try {
    const body = await readFile(filePath);
    res.writeHead(status, {
      "Content-Type": MIME[extname(filePath).toLowerCase()] || "application/octet-stream",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      ...extra,
    });
    res.end(body);
  } catch {
    res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Could not read that file.");
  }
}

const server = createServer(async (req, res) => {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405, { Allow: "GET, HEAD" });
    res.end("Method not allowed");
    return;
  }

  const pathname = (req.url || "/").split("?")[0];
  const filePath = safePath(pathname === "/" ? "/index.html" : pathname);
  const page404 = join(ROOT, "404.html");

  if (filePath === page404 || pathname === "/404" || pathname === "/404/") {
    await send(res, 404, page404, { "Content-Type": "text/html; charset=utf-8" });
    return;
  }

  if (filePath) {
    try {
      const info = await stat(filePath);
      if (info.isFile()) {
        await send(res, 200, filePath);
        return;
      }
    } catch {
      // fall through to the custom 404
    }
  }

  await send(res, 404, page404, { "Content-Type": "text/html; charset=utf-8" });
});

server.listen(PORT, HOST, () => {
  console.log(`Miso's Missing Home: http://${HOST}:${PORT}/lost`);
  console.log(`Home: http://${HOST}:${PORT}/`);
});
