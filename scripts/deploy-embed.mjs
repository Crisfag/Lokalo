// Déploiement sans l'envoi séparé des fichiers du site (« assets ») :
// les fichiers de public/ sont intégrés au Worker, qui les sert lui-même.
// Utile quand l'envoi des assets est bloqué (réseau d'entreprise, relais qui réécrit l'en-tête Authorization).
// Usage : node scripts/deploy-embed.mjs   (puis il lance « wrangler deploy » avec cette configuration)
import { readFileSync, writeFileSync, mkdirSync, readdirSync, statSync } from "node:fs";
import { join, relative, extname } from "node:path";
import { execFileSync } from "node:child_process";

const root = new URL("..", import.meta.url).pathname;
const out = join(root, "dist/deploy");
mkdirSync(out, { recursive: true });

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".json": "application/json", ".txt": "text/plain; charset=utf-8", ".ico": "image/x-icon", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".woff2": "font/woff2" };
const files = {};
(function walk(dir) {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) walk(p);
    else files["/" + relative(join(root, "public"), p)] = { type: TYPES[extname(p)] || "application/octet-stream", b64: readFileSync(p).toString("base64") };
  }
})(join(root, "public"));

writeFileSync(join(out, "assets.js"), `export default ${JSON.stringify(files)};\n`);
writeFileSync(join(out, "entry.js"), `import worker from "../../src/index.js";
import FILES from "./assets.js";
const bytes = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
const cache = {};
const ASSETS = {
  async fetch(request) {
    let path = new URL(request.url).pathname;
    if (path.endsWith("/")) path += "index.html";
    const f = FILES[path];
    if (!f) return new Response("Not found", { status: 404, headers: { "content-type": "text/plain; charset=utf-8" } });
    const body = (cache[path] ||= bytes(f.b64));
    const html = f.type.startsWith("text/html");
    return new Response(request.method === "HEAD" ? null : body, { headers: { "content-type": f.type, "cache-control": html ? "no-cache" : "public, max-age=300" } });
  },
};
export default {
  fetch: (request, env, ctx) => worker.fetch(request, { ...env, ASSETS }, ctx),
  scheduled: (event, env, ctx) => worker.scheduled(event, env, ctx),
};
`);

// Même configuration, sans le bloc [assets] et avec l'entrée ci-dessus.
let toml = readFileSync(join(root, "wrangler.toml"), "utf8");
toml = toml.replace(/^main = .*$/m, 'main = "entry.js"')
  .replace(/^\[assets\][\s\S]*?(?=^\[)/m, "")
  .replace(/^migrations_dir = .*$/m, 'migrations_dir = "../../migrations"');
writeFileSync(join(out, "wrangler.toml"), toml);
console.log(`${Object.keys(files).length} fichiers intégrés au Worker.`);
execFileSync("npx", ["wrangler", "deploy", "--config", join(out, "wrangler.toml")], { stdio: "inherit", cwd: root });
