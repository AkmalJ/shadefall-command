// Minimal static server for local play / capture.
import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { join, extname } from "node:path";
const root = new URL(".", import.meta.url).pathname;
const types: Record<string, string> = { ".html": "text/html", ".js": "text/javascript",
  ".json": "application/json", ".jpg": "image/jpeg", ".md": "text/plain" };
const port = +(process.env.PORT || 8917);
createServer((req, res) => {
  let p = decodeURIComponent((req.url || "/").split("?")[0]);
  if (p === "/") p = "/game/index.html";
  const file = join(root, p);
  if (!existsSync(file)) { res.writeHead(404); res.end("not found"); return; }
  res.writeHead(200, { "content-type": types[extname(file)] || "application/octet-stream" });
  res.end(readFileSync(file));
}).listen(port, () => console.log("serving on", port));
