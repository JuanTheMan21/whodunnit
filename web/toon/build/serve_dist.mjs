// Serves the built site the way the real host will: files from dist/site, answers from the sealed cases.
//   node web/toon/build/serve_dist.mjs [port]
import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const dist = fileURLToPath(new URL("../../../dist/", import.meta.url)), site = join(dist, "site");
const { onRequestPost } = await import(new URL("../../../dist/functions/api/ask.js", import.meta.url));
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".mp3": "audio/mpeg", ".css": "text/css", ".webp": "image/webp", ".png": "image/png" };

createServer(async (req, res) => {
  const { pathname } = new URL(req.url, "http://x");
  if (pathname === "/api/ask" && req.method === "POST") {
    let body = ""; for await (const c of req) body += c;
    const r = await onRequestPost({ request: new Request("http://x/api/ask", { method: "POST", body }) });
    res.writeHead(r.status, { "content-type": "application/json" }); res.end(await r.text()); return;
  }
  const file = normalize(join(site, pathname === "/" ? "index.html" : decodeURIComponent(pathname)));
  if (!file.startsWith(site) || !existsSync(file) || !statSync(file).isFile()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream" }); createReadStream(file).pipe(res);
}).listen(Number(process.argv[2] ?? 8092), "127.0.0.1");
