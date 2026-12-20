// Construit la démo autonome de Yuniid dans demo/dist : node demo/build.mjs
// Le vrai code du serveur (src/) et du site (public/) tourne dans le navigateur,
// avec une base SQLite locale (sql.js) et des paiements Stripe simulés.
import { build } from "esbuild";
import { readFileSync, writeFileSync, mkdirSync, rmSync, copyFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "demo", "dist");
const require = createRequire(import.meta.url);
rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, "demo-photos"), { recursive: true });

// 1. Le worker, avec nos propres Request/Response/Headers (les navigateurs effacent les cookies des vrais).
const res = await build({ entryPoints: [join(root, "src", "index.js")], bundle: true, format: "iife", globalName: "__yuniidWorker", write: false, target: "es2020", logLevel: "warning" });
const bundle = res.outputFiles[0].text;
const migrations = readdirSync(join(root, "migrations")).filter((f) => f.endsWith(".sql")).sort().map((f) => readFileSync(join(root, "migrations", f), "utf8"));
const version = new Date().toISOString();
const shim = readFileSync(join(root, "demo", "shim.js"), "utf8");
const [pre, post] = shim.split("// ---------- Le worker ----------");
if (!post) throw new Error("repère « Le worker » introuvable dans shim.js");
// Le worker est inséré dans la portée du shim : il y voit DResponse & co. sous les noms standard.
const workerBlock = `const __yuniidWorker = ((Response, Headers, Request) => {\n${bundle}\nreturn __yuniidWorker;\n})(DResponse, DHeaders, DRequest);\n`;
writeFileSync(join(out, "demo.js"), `const YUNIID_DEMO = ${JSON.stringify({ version, migrations })};\n${pre}${workerBlock}// ---------- Le worker ----------${post}`);

// 2. Le site, avec quelques branchements pour la démo.
let app = readFileSync(join(root, "public", "app.js"), "utf8");
const patch = (from, to) => { if (!app.includes(from)) throw new Error("introuvable dans app.js : " + from.slice(0, 60)); app = app.replace(from, to); };
patch("const photoUrl = (k) => `/photos/${k}`;", "const photoUrl = (k) => window.__demoPhoto(k);");
patch(`    else if (p[0] === "reservation" && p[1]) await pageBooking(p[1], q);`, `    else if (p[0] === "reservation" && p[1]) await pageBooking(p[1], q);\n    else if (p[0] === "demo-stripe") await window.__demoStripePage(app, p, q);`);
patch(`refreshMe().then(route);`, `window.__lk = { t, money, icon, toast, api, S, route, refreshMe, header, esc };\nrefreshMe().then(route);`);
writeFileSync(join(out, "app.js"), app);
for (const f of ["app.css", "art.js", "i18n.js", "legal.js"]) copyFileSync(join(root, "public", f), join(out, f));
copyFileSync(join(root, "demo", "demo.css"), join(out, "demo.css"));
copyFileSync(require.resolve("sql.js/dist/sql-asm-memory-growth.js"), join(out, "sql.js"));
mkdirSync(join(out, "fonts"), { recursive: true });
for (const f of readdirSync(join(root, "public", "fonts"))) copyFileSync(join(root, "public", "fonts", f), join(out, "fonts", f));
for (const f of readdirSync(join(root, "demo", "photos"))) copyFileSync(join(root, "demo", "photos", f), join(out, "demo-photos", f));

let html = readFileSync(join(root, "public", "index.html"), "utf8");
// Icônes, manifeste et préchargements du site : inutiles (et introuvables) dans la démo.
html = html.replace(/^<link rel="(icon|apple-touch-icon|manifest|preload)"[^>]*>\n/gm, "");
html = html.replace('href="/fonts/fonts.css"', 'href="fonts/fonts.css"').replace('href="/app.css">', 'href="app.css">\n<link rel="stylesheet" href="demo.css">')
  .replace(/<script src="\/art\.js"><\/script>\s*<script src="\/i18n\.js"><\/script>\s*<script src="\/legal\.js"><\/script>\s*<script src="\/app\.js"><\/script>/, '<script src="sql.js"></script>\n<script src="demo.js"></script>')
  .replace("<title>Yuniid · location de matériel entre voisins</title>", '<title>Yuniid, démo</title>\n<meta name="claude:search" content="Démo cliquable de Yuniid, une plateforme belge de location de matériel entre particuliers. On y cherche, réserve et paie du matériel, on publie des annonces et on gère son espace, avec des données fictives et des paiements simulés. Site jaune et noir, illustrations façon bande dessinée.">')
  .replace(", viewport-fit=cover", "");
if (!html.includes("demo.js")) throw new Error("scripts non remplacés dans index.html");
writeFileSync(join(out, "index.html"), html);
console.log("Démo construite dans demo/dist (" + readdirSync(out).length + " éléments)");
