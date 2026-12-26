// Yuniid — Worker unique : API sous /api, photos sous /photos, site statique (public/) pour le reste.
import { json, HttpError } from "./util.js";
import * as auth from "./auth.js";
import * as items from "./items.js";
import * as bookings from "./bookings.js";
import * as pay from "./stripe.js";
import * as deposit from "./deposit.js";
import * as wallet from "./wallet.js";
import * as checks from "./checks.js";
import * as seo from "./seo.js";
import * as admin from "./admin.js";
import * as jarvis from "./jarvis.js";
import * as identity from "./identity.js";

const routes = [
  ["POST", /^\/api\/auth\/signup$/, auth.signup],
  ["POST", /^\/api\/auth\/login$/, auth.login],
  ["POST", /^\/api\/auth\/logout$/, auth.logout],
  ["GET", /^\/api\/me$/, auth.me],
  ["PUT", /^\/api\/me$/, auth.updateMe],
  ["DELETE", /^\/api\/me$/, auth.deleteAccount],
  ["PUT", /^\/api\/me\/password$/, auth.changePassword],
  ["POST", /^\/api\/me\/avatar$/, auth.uploadAvatar],
  ["POST", /^\/api\/auth\/forgot$/, auth.forgot],
  ["POST", /^\/api\/auth\/reset$/, auth.reset],
  ["GET", /^\/api\/notifications$/, auth.notifications],
  ["POST", /^\/api\/notifications\/read$/, auth.readNotifications],
  ["GET", /^\/api\/favorites$/, items.favorites],
  ["PUT", /^\/api\/favorites\/([a-z0-9]+)$/, items.setFavorite],
  ["DELETE", /^\/api\/favorites\/([a-z0-9]+)$/, items.setFavorite],
  ["GET", /^\/api\/inbox$/, bookings.inbox],
  ["POST", /^\/api\/bookings\/batch$/, bookings.batch],
  ["GET", /^\/api\/me\/identity$/, identity.status],
  ["POST", /^\/api\/me\/identity\/pay$/, identity.payFee],
  ["POST", /^\/api\/me\/identity\/start$/, identity.start],
  ["PUT", /^\/api\/me\/birth$/, identity.setBirth],
  ["GET", /^\/api\/me\/payouts$/, pay.payoutStatus],
  ["POST", /^\/api\/me\/payouts$/, pay.startOnboarding],
  ["PUT", /^\/api\/me\/payouts\/iban$/, pay.changeIban],
  ["POST", /^\/api\/me\/payouts\/document$/, pay.uploadDocument],
  ["GET", /^\/api\/me\/wallet$/, wallet.wallet],
  ["POST", /^\/api\/me\/wallet\/payout$/, wallet.payout],
  ["POST", /^\/api\/bookings\/([a-z0-9]+)\/pay$/, pay.pay],
  ["POST", /^\/api\/bookings\/([a-z0-9]+)\/pay-wallet$/, wallet.payWithWallet],
  ["POST", /^\/api\/bookings\/([a-z0-9]+)\/checks\/(pickup|return)\/photo$/, checks.uploadPhoto],
  ["POST", /^\/api\/bookings\/([a-z0-9]+)\/checks\/(pickup|return)$/, checks.submit],
  ["POST", /^\/api\/bookings\/([a-z0-9]+)\/handover\/(pickup|return)$/, checks.handover],
  ["POST", /^\/api\/t$/, admin.track],
  ["GET", /^\/api\/admin\/overview$/, admin.overview],
  ["GET", /^\/api\/admin\/users$/, admin.users],
  ["GET", /^\/api\/admin\/users\.csv$/, admin.usersCsv],
  ["GET", /^\/api\/admin\/activity$/, admin.activity],
  ["GET", /^\/api\/admin\/brief$/, admin.brief],
  ["POST", /^\/api\/admin\/jarvis$/, jarvis.chat],
  ["GET", /^\/api\/bookings\/([a-z0-9]+)\/checks\/(pickup|return)\/([a-z0-9]+\.(?:jpg|png|webp))$/, checks.photo],
  ["POST", /^\/api\/bookings\/([a-z0-9]+)\/deposit-card$/, deposit.saveCard],
  ["POST", /^\/api\/bookings\/([a-z0-9]+)\/deposit$/, deposit.decide],
  ["POST", /^\/api\/stripe\/webhook$/, pay.webhook],

  ["GET", /^\/api\/items$/, items.search],
  ["GET", /^\/api\/deals$/, items.deals],
  ["GET", /^\/api\/home$/, items.latest],
  ["GET", /^\/api\/my\/items$/, items.mine],
  ["POST", /^\/api\/items$/, items.create],
  ["GET", /^\/api\/items\/([a-z0-9]+)$/, items.detail],
  ["PUT", /^\/api\/items\/([a-z0-9]+)$/, items.update],
  ["DELETE", /^\/api\/items\/([a-z0-9]+)$/, items.remove],
  ["GET", /^\/api\/items\/([a-z0-9]+)\/quote$/, items.getQuote],
  ["PUT", /^\/api\/items\/([a-z0-9]+)\/blocks$/, items.setBlocks],
  ["PUT", /^\/api\/items\/([a-z0-9]+)\/availability$/, items.setAvailability],
  ["POST", /^\/api\/items\/([a-z0-9]+)\/promos$/, items.addPromo],
  ["DELETE", /^\/api\/items\/([a-z0-9]+)\/promos\/([a-z0-9]+)$/, items.deletePromo],
  ["POST", /^\/api\/items\/([a-z0-9]+)\/photos$/, items.uploadPhoto],
  ["PUT", /^\/api\/items\/([a-z0-9]+)\/photos$/, items.updatePhotos],
  ["GET", /^\/api\/users\/([a-z0-9]+)$/, items.publicUser],

  ["POST", /^\/api\/bookings$/, bookings.create],
  ["GET", /^\/api\/bookings$/, bookings.list],
  ["GET", /^\/api\/bookings\/([a-z0-9]+)$/, bookings.get],
  ["POST", /^\/api\/bookings\/([a-z0-9]+)\/action$/, bookings.action],
  ["POST", /^\/api\/bookings\/([a-z0-9]+)\/messages$/, bookings.message],
  ["POST", /^\/api\/bookings\/([a-z0-9]+)\/review$/, bookings.review],
];

const SECURITY = {
  "x-content-type-options": "nosniff",
  "referrer-policy": "strict-origin-when-cross-origin",
  "x-frame-options": "DENY",
};
// Réponses de l'API : lisibles par les robots (pour afficher les pages), jamais indexées.
const API_HEADERS = { ...SECURITY, "x-robots-tag": "noindex" };

function withHeaders(res, extra) {
  const r = new Response(res.body, res);
  for (const [k, v] of Object.entries(extra)) r.headers.set(k, v);
  return r;
}

export default {
  async fetch(request, env0, ctx) {
    const env = { ...env0, ctx };
    const url = new URL(request.url);
    const path = url.pathname;
    // Une seule adresse publique : www.yuniid.be et l'ancienne adresse workers.dev renvoient vers yuniid.be.
    // L'API reste joignable partout (Stripe y envoie ses événements).
    const home = env.PUBLIC_ORIGIN;
    if (home && url.origin !== home && (request.method === "GET" || request.method === "HEAD") && !path.startsWith("/api/")
        && (url.hostname === "www." + new URL(home).hostname || url.hostname.endsWith(".workers.dev"))) {
      return Response.redirect(home + path + url.search, 301);
    }
    if (path.startsWith("/photos/")) return items.servePhoto(env, decodeURIComponent(path.slice(8)));
    if (path === "/stripe/retour") return pay.backFromStripe(url);
    if (path === "/robots.txt") return seo.robots(url);
    // Le service worker est relu à chaque visite, pour que l'appli installée suive toujours le site.
    // Jarvis : l'assistant de l'admin (page autonome, données réservées à l'admin).
    if (path === "/jarvis") { const r = withHeaders(await env.ASSETS.fetch(new Request(new URL("/jarvis.html", url), request)), SECURITY); r.headers.set("x-robots-tag", "noindex"); r.headers.set("cache-control", "no-cache"); return r; }
    if (path === "/sw.js") { const r = withHeaders(await env.ASSETS.fetch(request), SECURITY); r.headers.set("cache-control", "no-cache"); return r; }
    if (path === "/site.webmanifest") { const r = withHeaders(await env.ASSETS.fetch(request), SECURITY); r.headers.set("content-type", "application/manifest+json"); return r; }
    if (path === "/sitemap.xml") return seo.sitemap(env, url);
    if (path === "/llms.txt" || path === "/llms-full.txt") return seo.llms(env, url, path === "/llms-full.txt");
    if (env.INDEXNOW_KEY && path === `/${env.INDEXNOW_KEY}.txt`) return new Response(env.INDEXNOW_KEY, { headers: { "content-type": "text/plain; charset=utf-8" } });
    if (path === "/index.html") return Response.redirect(url.origin + "/", 301);
    // Pages du site (pas un fichier) : servies avec leur titre, leurs métadonnées et un contenu pour les robots.
    if (!path.startsWith("/api/") && (request.method === "GET" || request.method === "HEAD") && !/\.[a-z0-9]{2,12}$/i.test(path)) {
      return withHeaders(await seo.servePage(request, env, url), SECURITY);
    }
    if (!path.startsWith("/api/")) return withHeaders(await env.ASSETS.fetch(request), SECURITY);

    // Les écritures doivent venir du site lui-même.
    const origin = request.headers.get("origin");
    if (request.method !== "GET" && origin && origin !== url.origin) return json({ error: "bad_origin" }, 403);

    for (const [method, re, handler] of routes) {
      const m = path.match(re);
      if (m && method === request.method) {
        try {
          return withHeaders(await handler(request, env, ...m.slice(1)), API_HEADERS);
        } catch (e) {
          if (e instanceof HttpError) return json({ error: e.code }, e.status);
          console.error(e);
          return json({ error: "server_error" }, 500);
        }
      }
    }
    return json({ error: "not_found" }, 404);
  },

  // Toutes les heures : locations terminées, demandes expirées, virements aux propriétaires, cautions.
  async scheduled(event, env0, ctx) {
    const env = { ...env0, ctx };
    // housekeeping lance aussi les virements et les cautions (via env.ctx).
    ctx.waitUntil(bookings.housekeeping(env));
  },
};
